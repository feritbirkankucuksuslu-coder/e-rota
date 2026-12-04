import { describe, it, expect } from 'vitest';
import { buildSegments } from '../src/segments.js';

const base = { speeds: [], breakKm: [], tempC: 15, cruiseKmh: 120 };
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

describe('buildSegments', () => {
  it('0→500 m→0 profilinde zirve sınır olur, toplam tırmanış 500, iniş 500', () => {
    const segs = buildSegments({ ...base, samples: [{ km: 0, elevM: 0 }, { km: 20, elevM: 500 }, { km: 40, elevM: 0 }], maxLenKm: 40 });
    expect(segs.length).toBe(2);
    expect(segs[0].distanceKm).toBeCloseTo(20);
    expect(sum(segs.map((s) => s.climbM))).toBeCloseTo(500);
    expect(sum(segs.map((s) => s.descentM))).toBeCloseTo(500);
    expect(segs[0].descentM).toBe(0);
    expect(segs[1].climbM).toBe(0);
  });
  it('breakKm her biri parça sınırı, toplam mesafe korunur', () => {
    const segs = buildSegments({ ...base, samples: [{ km: 0, elevM: 0 }, { km: 30, elevM: 0 }], breakKm: [7, 13.5], maxLenKm: 100 });
    expect(segs.map((s) => s.distanceKm)).toEqual([7, 6.5, 16.5]);
    expect(sum(segs.map((s) => s.distanceKm))).toBeCloseTo(30);
  });
  it('maxLenKm (varsayılan 10) ile bölünür', () => {
    const segs = buildSegments({ ...base, samples: [{ km: 0, elevM: 0 }, { km: 25, elevM: 0 }] });
    expect(segs.map((s) => s.distanceKm)).toEqual([10, 10, 5]);
  });
  it('hız ≥80 ise max(yol, cruise); değilse yol hızı', () => {
    const samples = [{ km: 0, elevM: 0 }, { km: 20, elevM: 0 }];
    const a = buildSegments({ ...base, samples, speeds: [{ fromKm: 0, toKm: 10, speedKmh: 100 }, { fromKm: 10, toKm: 20, speedKmh: 50 }] });
    expect(a.map((s) => s.speedKmh)).toEqual([120, 50]);
    const b = buildSegments({ ...base, samples, cruiseKmh: 90, speeds: [{ fromKm: 0, toKm: 20, speedKmh: 110 }] });
    expect(b[0].speedKmh).toBe(110);
  });
  it('uzun (>10 km) karışık manevrada düşük ortalama hız yerine max(yol, cruise) kullanılır', () => {
    const samples = [{ km: 0, elevM: 0 }, { km: 30, elevM: 0 }];
    const segs = buildSegments({ ...base, samples, maxLenKm: 100, speeds: [{ fromKm: 0, toKm: 30, speedKmh: 70 }] });
    expect(segs.map((s) => s.speedKmh)).toEqual([120]);
  });
  it('hız aralığı sınırı parça sınırıdır; tempC aktarılır', () => {
    const segs = buildSegments({ ...base, tempC: 7, samples: [{ km: 0, elevM: 0 }, { km: 20, elevM: 0 }], speeds: [{ fromKm: 0, toKm: 4, speedKmh: 50 }, { fromKm: 4, toKm: 20, speedKmh: 90 }], maxLenKm: 100 });
    expect(segs.map((s) => s.distanceKm)).toEqual([4, 16]);
    expect(segs.every((s) => s.tempC === 7)).toBe(true);
  });
  it('30 m altı dalgalanma sınır oluşturmaz', () => {
    const segs = buildSegments({ ...base, samples: [{ km: 0, elevM: 0 }, { km: 5, elevM: 20 }, { km: 8, elevM: 0 }], maxLenKm: 100 });
    expect(segs).toHaveLength(1);
    expect(segs[0].climbM).toBeCloseTo(20);
    expect(segs[0].descentM).toBeCloseTo(20);
  });
  it('kesme noktasında yükseklik doğrusal ara değer', () => {
    const segs = buildSegments({ ...base, samples: [{ km: 0, elevM: 0 }, { km: 20, elevM: 200 }], breakKm: [5], maxLenKm: 100 });
    expect(segs[0].climbM).toBeCloseTo(50);
    expect(segs[1].climbM).toBeCloseTo(150);
  });
});
