import { chargeMinutes } from './charging.js';
import {
  DETOUR_SPEED_KMH,
  MIN_FINAL_SOC,
  RESERVE_UNVERIFIED,
  RESERVE_VERIFIED,
  ROUTE_FLOOR_SOC,
  SOC_STEP,
  STOP_OVERHEAD_MIN,
} from './constants.js';
import { segmentEnergyKwh, simulate, sliceSegments } from './energy.js';
import type { RouteStation, Segment, Station, Vehicle } from './types.js';
import { isChargeCurve } from './vehicles.js';

export interface PlanInput {
  vehicle: Vehicle;
  segments: Segment[];
  stations: RouteStation[];
  startSoc: number;
  minArrivalSoc: number;
  stopReserveSoc?: number; // yalnız yükseltir
  loadKg: number;
  preference: 'fastest' | 'fewest';
}

export interface Stop {
  station: Station;
  atKm: number;
  arriveSoc: number;
  departSoc: number;
  chargeMin: number;
  backup: Station | null;
  warning: 'no_backup' | null;
}

export type PlanResult =
  | { ok: true; stops: Stop[]; arrivalSoc: number; totalMinutes: number }
  | { ok: false; reason: 'unreachable' | 'invalid_input'; suggestion: string };

/** Şarj eşiği karşılaştırmalarında tam sınırdaki değer geçerli sayılır. */
const EPS = 1e-9;
const atLeast = (soc: number, min: number): boolean => soc >= min - EPS;

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** Rota üzerindeki bir konum: başlangıç (sapmasız km 0) veya bir istasyon. */
interface Place {
  atKm: number;
  detourKm: number;
}

interface Label {
  stops: number;
  minutes: number;
  prev: Label | null;
  rs: RouteStation | null; // null = başlangıç
  arriveSoc: number;
  departSoc: number;
  chargeMin: number;
}

function invalid(suggestion: string): PlanResult {
  return { ok: false, reason: 'invalid_input', suggestion };
}

/** Yalnız kaydın biçimi; bilinmeyen güç veya soket hata değildir, isEligible eler. */
function isRouteStation(x: unknown): boolean {
  if (typeof x !== 'object' || x === null) return false;
  const { station: s, atKm, detourKm } = x as Record<string, unknown>;
  if (typeof s !== 'object' || s === null) return false;
  const { id, connectors } = s as Record<string, unknown>;
  return typeof id === 'string' && Array.isArray(connectors) && typeof atKm === 'number' && typeof detourKm === 'number';
}

function validate(input: PlanInput): string | null {
  const { vehicle: v, segments, startSoc, minArrivalSoc, stopReserveSoc, loadKg, preference } = input;
  if (!isNum(startSoc) || startSoc <= 0 || startSoc > 100)
    return 'Başlangıç şarjı %0’dan büyük ve en çok %100 olmalı.';
  if (!isNum(minArrivalSoc) || minArrivalSoc < 0 || minArrivalSoc > 100)
    return 'Hedefe varış şarjı %0 ile %100 arasında olmalı.';
  if (stopReserveSoc !== undefined && (!isNum(stopReserveSoc) || stopReserveSoc < 0 || stopReserveSoc > 100))
    return 'Durak güvenlik payı %0 ile %100 arasında olmalı.';
  if (!isNum(loadKg) || loadKg < 0) return 'Yük ağırlığı sıfır veya pozitif olmalı.';
  if (preference !== 'fastest' && preference !== 'fewest') return 'Tercih “en hızlı” veya “en az durak” olmalı.';
  if (!Array.isArray(segments) || segments.length === 0) return 'Rota boş; önce bir güzergâh seçin.';
  for (const s of segments) {
    if (
      !isNum(s.distanceKm) || s.distanceKm <= 0 || !isNum(s.speedKmh) || s.speedKmh <= 0 ||
      !isNum(s.climbM) || s.climbM < 0 || !isNum(s.descentM) || s.descentM < 0 || !isNum(s.tempC)
    )
      return 'Rota verisi hatalı; güzergâhı yeniden hesaplayın.';
  }
  if (!Array.isArray(input.stations) || !Array.from(input.stations).every(isRouteStation))
    return 'İstasyon listesi hatalı.';
  if (
    !isNum(v.usableKwh) || v.usableKwh <= 0 || !isNum(v.whPerKm90) || v.whPerKm90 <= 0 ||
    !isNum(v.massKg) || v.massKg <= 0 || !isNum(v.maxDcKw) || v.maxDcKw <= 0 ||
    !Array.isArray(v.connectors) || !isChargeCurve(v.chargeCurve)
  )
    return 'Araç bilgileri eksik veya hatalı; araç seçimini kontrol edin.';
  return null;
}

/** Gücü bilinen ve pozitif, soketi uyan, rota üzerinde konumlanmış istasyonlar. */
function isEligible(rs: RouteStation, v: Vehicle, totalKm: number): boolean {
  const s = rs.station;
  return (
    isNum(s.powerKw) && s.powerKw > 0 &&
    s.connectors.some((c) => v.connectors.includes(c)) &&
    isNum(rs.atKm) && rs.atKm >= 0 && rs.atKm <= totalKm &&
    isNum(rs.detourKm) && rs.detourKm >= 0
  );
}

/** Tek yön sapma: 50 km/s, düz; sıcaklık komşu segmentten (birden çoksa en çok tüketeni). */
function detour(v: Vehicle, segments: Segment[], loadKg: number, p: Place): Segment[] {
  if (p.detourKm <= 0) return [];
  let best: Segment | null = null;
  let startKm = 0;
  for (const s of segments) {
    const endKm = startKm + s.distanceKm;
    if (p.atKm >= startKm && p.atKm <= endKm) {
      const cand: Segment = { distanceKm: p.detourKm, speedKmh: DETOUR_SPEED_KMH, climbM: 0, descentM: 0, tempC: s.tempC };
      if (best === null || segmentEnergyKwh(v, cand, loadKg) > segmentEnergyKwh(v, best, loadKg)) best = cand;
    }
    startKm = endKm;
  }
  return best ? [best] : [];
}

const driveMinutes = (segs: Segment[]): number => segs.reduce((m, s) => m + (s.distanceKm / s.speedKmh) * 60, 0);
const lengthKm = (segs: Segment[]): number => segs.reduce((km, s) => km + s.distanceKm, 0);

function better(a: Label, b: Label | undefined, preference: PlanInput['preference']): boolean {
  if (b === undefined) return true;
  if (preference === 'fewest' && a.stops !== b.stops) return a.stops < b.stops;
  return a.minutes < b.minutes;
}

export function planTrip(input: PlanInput): PlanResult {
  const problem = validate(input);
  if (problem) return invalid(problem);

  const { vehicle: v, segments, loadKg, preference } = input;
  const totalKm = lengthKm(segments);
  const pay = Math.max(v.verified ? RESERVE_VERIFIED : RESERVE_UNVERIFIED, input.stopReserveSoc ?? 0);
  const finalFloor = Math.max(MIN_FINAL_SOC, input.minArrivalSoc);
  const stations = input.stations.filter((rs) => isEligible(rs, v, totalKm)).sort((a, b) => a.atKm - b.atKm);

  const leg = (from: Place, toKm: number, to: Place | null): Segment[] => [
    ...detour(v, segments, loadKg, from),
    ...sliceSegments(segments, from.atKm, toKm),
    ...(to ? detour(v, segments, loadKg, to) : []),
  ];

  const startPlace: Place = { atKm: 0, detourKm: 0 };
  const start: Label = { stops: 0, minutes: 0, prev: null, rs: null, arriveSoc: input.startSoc, departSoc: input.startSoc, chargeMin: 0 };
  const labels: Map<number, Label>[] = stations.map(() => new Map());
  let bestFinal: { label: Label; minutes: number; arrivalSoc: number } | null = null;

  const expand = (label: Label, from: Place, fromIndex: number): void => {
    // Hedefe doğrudan.
    const finalLeg = leg(from, totalKm, null);
    const fin = simulate(v, finalLeg, loadKg, label.departSoc);
    if (atLeast(fin.minSoc, ROUTE_FLOOR_SOC) && atLeast(fin.endSoc, finalFloor)) {
      const done: Label = { ...label, minutes: label.minutes + driveMinutes(finalLeg) };
      if (bestFinal === null || better(done, bestFinal.label, preference))
        bestFinal = { label: done, minutes: done.minutes, arrivalSoc: fin.endSoc };
    }
    // Yalnız ileri yönde sonraki istasyonlar.
    for (let j = fromIndex + 1; j < stations.length; j++) {
      const to = stations[j];
      if (label.rs !== null && to.atKm <= from.atKm) continue;
      const segs = leg(from, to.atKm, to);
      const sim = simulate(v, segs, loadKg, label.departSoc);
      if (!atLeast(sim.minSoc, ROUTE_FLOOR_SOC) || !atLeast(sim.endSoc, pay)) continue;
      const drive = driveMinutes(segs);
      const kw = to.station.powerKw as number;
      for (let d = Math.floor(sim.endSoc / SOC_STEP) * SOC_STEP; d <= 100; d += SOC_STEP) {
        if (d <= sim.endSoc + EPS) continue;
        const charge = chargeMinutes(v, kw, sim.endSoc, d);
        if (!isNum(charge) || charge < 0) continue;
        const next: Label = {
          stops: label.stops + 1,
          minutes: label.minutes + drive + charge + STOP_OVERHEAD_MIN,
          prev: label,
          rs: to,
          arriveSoc: sim.endSoc,
          departSoc: d,
          chargeMin: charge,
        };
        if (better(next, labels[j].get(d), preference)) labels[j].set(d, next);
      }
    }
  };

  // İstasyonlar km'ye göre sıralı ve kenarlar yalnız ileri gittiği için tek geçiş yeterli.
  expand(start, startPlace, -1);
  stations.forEach((rs, i) => {
    for (const label of labels[i].values()) expand(label, rs, i);
  });

  if (bestFinal === null) {
    const suggestion =
      stations.length === 0 && input.stations.length > 0
        ? 'Rotadaki istasyonlar aracınıza uygun değil (soket uyumsuz veya gücü bilinmiyor). Daha yüksek şarjla yola çıkın ya da başka bir güzergâh deneyin.'
        : 'Bu şarj seviyesiyle güvenli bir plan bulunamadı. Daha yüksek şarjla yola çıkın ya da daha çok şarj istasyonu olan bir güzergâh deneyin.';
    return { ok: false, reason: 'unreachable', suggestion };
  }

  const { label: last, minutes, arrivalSoc } = bestFinal as { label: Label; minutes: number; arrivalSoc: number };
  const chain: Label[] = [];
  for (let l: Label | null = last; l !== null && l.rs !== null; l = l.prev) chain.unshift(l);

  const stops: Stop[] = chain.map((l) => {
    const rs = l.rs as RouteStation;
    const backup = findBackup(rs);
    return {
      station: rs.station,
      atKm: rs.atKm,
      arriveSoc: l.arriveSoc,
      departSoc: l.departSoc,
      chargeMin: l.chargeMin,
      backup,
      warning: backup ? null : 'no_backup',
    };
  });
  return { ok: true, stops, arrivalSoc, totalMinutes: minutes };

  /** Asıl duraktan `pay` şarjla, şarj etmeden ulaşılabilen en yakın diğer uygun istasyon. */
  function findBackup(main: RouteStation): Station | null {
    let best: { station: Station; km: number } | null = null;
    for (const cand of stations) {
      if (cand.station.id === main.station.id) continue;
      const segs =
        cand.atKm >= main.atKm
          ? leg(main, cand.atKm, cand)
          : [
              ...detour(v, segments, loadKg, main),
              // Geride kalan istasyon: yol ters yönde gidilir, tırmanış ile iniş yer değiştirir.
              ...sliceSegments(segments, cand.atKm, main.atKm)
                .reverse()
                .map((s) => ({ ...s, climbM: s.descentM, descentM: s.climbM })),
              ...detour(v, segments, loadKg, cand),
            ];
      const sim = simulate(v, segs, loadKg, pay);
      if (!atLeast(sim.minSoc, ROUTE_FLOOR_SOC) || !atLeast(sim.endSoc, ROUTE_FLOOR_SOC)) continue;
      const km = lengthKm(segs);
      if (best === null || km < best.km) best = { station: cand.station, km };
    }
    return best ? best.station : null;
  }
}
