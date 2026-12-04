import { describe, expect, it } from 'vitest';
import { segmentEnergyKwh, simulate, sliceSegments } from '../src/energy.js';
import type { Segment } from '../src/types.js';
import { flat, testVehicle } from './fixtures.js';

const e = (s: Segment) => segmentEnergyKwh(testVehicle, s, 0);

describe('segmentEnergyKwh', () => {
  it('referans hız ve sıcaklıkta taban tüketimi verir', () => {
    expect(e(flat(100))).toBeCloseTo(18.0, 2);
  });

  it('yüksek hızda tüketimi artırır', () => {
    expect(e(flat(100, { speedKmh: 120 }))).toBeCloseTo(25.7, 1);
  });

  it('soğukta tüketimi artırır', () => {
    expect(e(flat(100, { tempC: 0 }))).toBeCloseTo(21.6, 2);
  });

  it('sıcakta tüketimi artırır', () => {
    expect(e(flat(100, { tempC: 35 }))).toBeCloseTo(19.44, 2);
  });

  it('tırmanış enerjisini ekler', () => {
    expect(e(flat(100, { climbM: 1000 }))).toBeCloseTo(24.06, 2);
  });

  it('inişte geri kazanımı düşer', () => {
    expect(e(flat(100, { descentM: 1000 }))).toBeCloseTo(14.73, 2);
  });

  it('yükü tırmanış kütlesine katar', () => {
    expect(segmentEnergyKwh(testVehicle, flat(100, { climbM: 1000 }), 500)).toBeCloseTo(25.57, 2);
  });
});

describe('sliceSegments', () => {
  it('tırmanışı mesafeyle orantılı böler', () => {
    const half = sliceSegments([flat(100, { climbM: 1000 })], 25, 75);
    expect(half).toEqual([flat(50, { climbM: 500 })]);
  });

  it('birden çok segmenti keser, aralık dışındakileri atar', () => {
    const route = [flat(10), flat(20, { descentM: 200 }), flat(30, { speedKmh: 120 })];
    expect(sliceSegments(route, 20, 40)).toEqual([
      flat(10, { descentM: 100 }),
      flat(10, { speedKmh: 120 }),
    ]);
    expect(sliceSegments(route, 10, 30)).toEqual([flat(20, { descentM: 200 })]);
  });

  it('karma parçanın bir kısmı alınırken tüm tırmanışı sayar, inişi saymaz', () => {
    expect(sliceSegments([flat(100, { climbM: 1000, descentM: 1000 })], 0, 50)).toEqual([flat(50, { climbM: 1000 })]);
  });

  it('ters yönde karma parçanın bir kısmı alınırken de tüm tırmanışı sayar', () => {
    expect(sliceSegments([flat(100, { climbM: 1000, descentM: 1000 })], 0, 50, true)).toEqual([flat(50, { climbM: 1000 })]);
  });

  it('ters yönde tırmanış ile iniş yer değiştirir, sonra en kötü durum uygulanır', () => {
    expect(sliceSegments([flat(100, { climbM: 400, descentM: 1000 })], 25, 75, true)).toEqual([flat(50, { climbM: 1000 })]);
  });

  it('tam alınan karma parça değişmez; ters yönde yalnız yer değiştirir', () => {
    const s = flat(100, { climbM: 400, descentM: 1000 });
    expect(sliceSegments([s], 0, 100)).toEqual([s]);
    expect(sliceSegments([s], 0, 100, true)).toEqual([flat(100, { climbM: 1000, descentM: 400 })]);
  });

  it('ters yönde parça sırası da ters çevrilir', () => {
    const route = [flat(10, { speedKmh: 50 }), flat(10, { speedKmh: 120 })];
    expect(sliceSegments(route, 0, 20, true)).toEqual([flat(10, { speedKmh: 120 }), flat(10, { speedKmh: 50 })]);
  });
});

describe('simulate', () => {
  it('geri kazanımda şarj %100 üstüne çıkmaz', () => {
    expect(simulate(testVehicle, [flat(10, { descentM: 2500 })], 0, 100).endSoc).toBe(100);
  });

  it('tırmanışı ve inişi olan segmentte en kötü sırayı alır: gizli zirve', () => {
    const r = simulate(testVehicle, [flat(60, { climbM: 2500, descentM: 2500 })], 0, 33);
    expect(r.minSoc).toBeCloseTo(0.58, 2);
    expect(r.endSoc).toBeCloseTo(10.8, 1);
  });

  it('tırmanışı ve inişi olan segment dolu bataryada bölünmüş vadiden yüksek bitmez', () => {
    const merged = simulate(testVehicle, [flat(60, { climbM: 2500, descentM: 2500 })], 0, 100);
    const split = simulate(testVehicle, [flat(30, { descentM: 2500 }), flat(30, { climbM: 2500 })], 0, 100);
    expect(merged.endSoc).toBeLessThanOrEqual(split.endSoc);
    expect(merged.endSoc).toBeCloseTo(67.58, 2);
  });

  it('bitiş ve yol boyunca en düşük şarjı verir', () => {
    const route = [flat(100, { climbM: 1000 }), flat(10, { descentM: 2500 })];
    const r = simulate(testVehicle, route, 0, 80);
    expect(r.minSoc).toBeCloseTo(49.93, 2);
    expect(r.endSoc).toBeCloseTo(57.9, 2);
  });
});
