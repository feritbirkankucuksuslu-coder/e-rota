import type { Segment } from '@e-rota/engine';

export type Sample = { km: number; elevM: number };
export type SpeedSpan = { fromKm: number; toKm: number; speedKmh: number };

const EPS = 1e-9;
const PEAK_M = 30;
const LONG_SPAN_KM = 10;

function elevAt(s: Sample[], km: number): number {
  if (km <= s[0].km) return s[0].elevM;
  const last = s[s.length - 1];
  if (km >= last.km) return last.elevM;
  let i = 1;
  while (s[i].km < km) i++;
  const span = s[i].km - s[i - 1].km;
  const t = span === 0 ? 0 : (km - s[i - 1].km) / span;
  return s[i - 1].elevM + (s[i].elevM - s[i - 1].elevM) * t;
}

/** 30 m'yi aşan zirve/vadi dönüm noktalarının km değerleri. */
function turningKms(s: Sample[]): number[] {
  const out: number[] = [];
  let ext = 0; // mevcut aday uç
  let dir = 0;
  for (let i = 1; i < s.length; i++) {
    const d = s[i].elevM - s[ext].elevM;
    if (dir === 0) {
      if (Math.abs(d) > PEAK_M) {
        dir = d > 0 ? 1 : -1;
        ext = i;
      }
    } else if (dir * d >= 0) {
      ext = i;
    } else if (-dir * d > PEAK_M) {
      out.push(s[ext].km);
      dir = -dir;
      ext = i;
    }
  }
  return out;
}

export function buildSegments(input: {
  samples: Sample[];
  speeds: SpeedSpan[];
  breakKm: number[];
  tempC: number;
  cruiseKmh: number;
  maxLenKm?: number;
}): Segment[] {
  const { samples, speeds, breakKm, tempC, cruiseKmh } = input;
  const maxLen = input.maxLenKm ?? 10;
  if (samples.length < 2) return [];
  const s = [...samples].sort((a, b) => a.km - b.km);
  const total = s[s.length - 1].km;
  const start = s[0].km;

  const cuts = new Set<number>([start, total]);
  const add = (k: number) => {
    if (k > start + EPS && k < total - EPS) cuts.add(k);
  };
  breakKm.forEach(add);
  for (let k = start + maxLen; k < total - EPS; k += maxLen) add(k);
  speeds.forEach((sp) => {
    add(sp.fromKm);
    add(sp.toKm);
  });
  turningKms(s).forEach(add);

  const sorted = [...cuts].sort((a, b) => a - b);
  // çok yakın kesmeleri birleştir
  const pts = sorted.filter((k, i) => i === 0 || k - sorted[i - 1] > EPS);
  const segs: Segment[] = [];
  for (let i = 1; i < pts.length; i++) {
    const from = pts[i - 1];
    const to = pts[i];
    const path = [{ km: from, elevM: elevAt(s, from) }, ...s.filter((p) => p.km > from + EPS && p.km < to - EPS), { km: to, elevM: elevAt(s, to) }];
    let climb = 0;
    let descent = 0;
    for (let j = 1; j < path.length; j++) {
      const d = path[j].elevM - path[j - 1].elevM;
      if (d > 0) climb += d;
      else descent -= d;
    }
    const mid = (from + to) / 2;
    const span = speeds.find((sp) => mid >= sp.fromKm && mid < sp.toKm);
    const road = span?.speedKmh;
    // Uzun (>10 km) manevra şehir+otoyol karışık ortalamadır; v² yüzünden enerjiyi
    // iyimser gösterir. Güvenli taraf: max(yol, cruise).
    const longMix = span !== undefined && span.toKm - span.fromKm > LONG_SPAN_KM;
    const speedKmh = road === undefined ? cruiseKmh : road >= 80 || longMix ? Math.max(road, cruiseKmh) : road;
    segs.push({ distanceKm: to - from, speedKmh, climbM: climb, descentM: descent, tempC });
  }
  return segs;
}
