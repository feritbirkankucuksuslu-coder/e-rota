import {
  AERO_SHARE,
  CLIMB_EFFICIENCY,
  COLD_BELOW_C,
  COLD_PER_C,
  HOT_ABOVE_C,
  HOT_PER_C,
  REF_SPEED_KMH,
  REGEN_EFFICIENCY,
} from './constants.js';
import type { Segment, Vehicle } from './types.js';

const GRAVITY = 9.81;
const JOULES_PER_KWH = 3.6e6;

export function segmentEnergyKwh(v: Vehicle, s: Segment, loadKg: number): number {
  const base = (v.whPerKm90 / 1000) * s.distanceKm;
  const speed = 1 - AERO_SHARE + AERO_SHARE * (s.speedKmh / REF_SPEED_KMH) ** 2;
  const temp =
    1 +
    Math.max(0, COLD_BELOW_C - s.tempC) * COLD_PER_C +
    Math.max(0, s.tempC - HOT_ABOVE_C) * HOT_PER_C;
  const kwhPerMeter = ((v.massKg + loadKg) * GRAVITY) / JOULES_PER_KWH;
  const climb = (kwhPerMeter * s.climbM) / CLIMB_EFFICIENCY;
  const regen = kwhPerMeter * s.descentM * REGEN_EFFICIENCY;
  return base * speed * temp + climb - regen;
}

/**
 * [fromKm, toKm] aralığındaki parçalar. Tek yönlü parçada tırmanış ve iniş mesafeyle orantılı bölünür.
 * Hem tırmanışı hem inişi olan (karma) parçanın yalnız bir kısmı alınıyorsa sıra bilinmez:
 * en kötü durum varsayılır, tüm tırmanış sayılır, iniş sayılmaz.
 * reverse: yol ters yönde gidilir; tırmanış ile iniş yer değiştirir, parça sırası ters çevrilir.
 */
export function sliceSegments(segments: Segment[], fromKm: number, toKm: number, reverse = false): Segment[] {
  const sliced: Segment[] = [];
  let startKm = 0;
  for (const s of segments) {
    const endKm = startKm + s.distanceKm;
    const km = Math.min(endKm, toKm) - Math.max(startKm, fromKm);
    if (km > 0) {
      const share = km / s.distanceKm;
      const climb = reverse ? s.descentM : s.climbM;
      const descent = reverse ? s.climbM : s.descentM;
      if (share < 1 - 1e-9 && climb > 0 && descent > 0) {
        sliced.push({ ...s, distanceKm: km, climbM: climb, descentM: 0 });
      } else {
        sliced.push({ ...s, distanceKm: km, climbM: climb * share, descentM: descent * share });
      }
    }
    startKm = endKm;
  }
  return reverse ? sliced.reverse() : sliced;
}

/**
 * minSoc başlangıç şarjını da kapsar.
 * Hem tırmanışı hem inişi olan segmentte sıra bilinmez, iki sıranın en kötüsü alınır:
 * en düşük nokta için önce tüm tüketim (geri kazanımsız), bitiş şarjı için önce geri
 * kazanım (%100 sınırında kırpılır).
 */
export function simulate(
  v: Vehicle,
  segments: Segment[],
  loadKg: number,
  startSoc: number,
): { endSoc: number; minSoc: number } {
  let soc = startSoc;
  let minSoc = startSoc;
  const socUsed = (s: Segment): number => (segmentEnergyKwh(v, s, loadKg) / v.usableKwh) * 100;
  for (const s of segments) {
    if (s.climbM > 0 && s.descentM > 0) {
      const used = socUsed({ ...s, descentM: 0 });
      const regen = used - socUsed(s);
      minSoc = Math.min(minSoc, soc - used);
      soc = Math.min(100, soc + regen) - used;
    } else {
      soc = Math.min(100, soc - socUsed(s));
    }
    minSoc = Math.min(minSoc, soc);
  }
  return { endSoc: soc, minSoc };
}
