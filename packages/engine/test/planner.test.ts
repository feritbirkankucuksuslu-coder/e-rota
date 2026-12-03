import { describe, expect, it } from 'vitest';
import { planTrip } from '../src/planner.js';
import type { PlanInput } from '../src/planner.js';
import { flat, station, testVehicle } from './fixtures.js';

const base = { vehicle: testVehicle, startSoc: 80, minArrivalSoc: 10, loadKg: 0, preference: 'fastest' as const };

describe('planTrip', () => {
  it('durak gerekmeyen rota', () => {
    const a = planTrip({ ...base, segments: [flat(100)], stations: [] });
    expect(a).toMatchObject({ ok: true, stops: [] });
  });

  it('tek durak', () => {
    const b = planTrip({ ...base, segments: [flat(400)], stations: [station('A', 200)] });
    if (!b.ok) throw new Error(b.suggestion);
    expect(b.stops).toHaveLength(1);
    expect(b.stops[0].arriveSoc).toBeCloseTo(35, 1);
    expect(b.stops[0].departSoc).toBe(55);
    expect(b.stops[0].chargeMin).toBeCloseTo(9.6, 1);
    expect(b.totalMinutes).toBeCloseTo(281.27, 1);
    expect(b.stops[0].warning).toBe('no_backup');
  });

  it('yedek bulunur', () => {
    const c = planTrip({ ...base, segments: [flat(400)], stations: [station('A', 200), station('B', 220)] });
    expect(c.ok && c.stops.every((s) => s.backup !== null && s.warning === null)).toBe(true);
  });

  it('güvenlik payı: km 280de varış %17 -> beta araçta reddedilir, doğrulanmışta kabul', () => {
    const d = { ...base, segments: [flat(400)], stations: [station('A', 280)] };
    expect(planTrip(d).ok).toBe(false);
    expect(planTrip({ ...d, vehicle: { ...testVehicle, verified: true } }).ok).toBe(true);
  });

  it('zirve kuralı', () => {
    const hill = [flat(50, { climbM: 2500 }), flat(10, { descentM: 2500 })];
    expect(planTrip({ ...base, startSoc: 33, segments: hill, stations: [] }).ok).toBe(false);
    expect(planTrip({ ...base, startSoc: 36, segments: hill, stations: [] }).ok).toBe(true);
  });

  it('bilinmeyen güç / uyumsuz soket', () => {
    for (const over of [{ powerKw: null }, { connectors: ['CHAdeMO' as const] }])
      expect(planTrip({ ...base, segments: [flat(400)], stations: [station('A', 200, over)] }).ok).toBe(false);
  });

  it('ulaşılamaz', () => {
    const f = planTrip({ ...base, startSoc: 15, segments: [flat(400)], stations: [station('A', 200)] });
    expect(f).toMatchObject({ ok: false, reason: 'unreachable' });
    if (!f.ok) expect(f.suggestion).toMatch(/şarj/i);
  });

  it('geçersiz girdi', () => {
    for (const over of [{ startSoc: 0 }, { startSoc: 101 }, { startSoc: NaN }, { segments: [] }])
      expect(planTrip({ ...base, segments: [flat(100)], stations: [], ...over })).toMatchObject({
        ok: false,
        reason: 'invalid_input',
      });
  });

  it('son varış alt sınırı: 0 istense de %10', () => {
    expect(planTrip({ ...base, startSoc: 30, minArrivalSoc: 0, segments: [flat(100)], stations: [] }).ok).toBe(false);
  });

  it('az durak', () => {
    const g = planTrip({
      ...base,
      preference: 'fewest',
      segments: [flat(400)],
      stations: [station('A', 120), station('B', 200), station('C', 280)],
    });
    expect(g.ok && g.stops.length).toBe(1);
  });
});

describe('planTrip güvenlik ekleri', () => {
  it('sıfır veya negatif güçlü istasyon planlanmaz', () => {
    for (const powerKw of [0, -50])
      expect(planTrip({ ...base, segments: [flat(400)], stations: [station('A', 200, { powerKw })] })).toMatchObject({
        ok: false,
        reason: 'unreachable',
      });
  });

  it('stopReserveSoc payı yalnız yükseltir', () => {
    // A'ya varış %35: pay 10 istense de beta için %20 geçerli, 40 istenirse reddedilir.
    const input = { ...base, segments: [flat(400)], stations: [station('A', 200)] };
    expect(planTrip({ ...input, stopReserveSoc: 10 }).ok).toBe(true);
    expect(planTrip({ ...input, stopReserveSoc: 40 }).ok).toBe(false);
  });

  it('tam sınırdaki varış geçerlidir (1e-9 tolerans)', () => {
    // 29 km = %6.525; 16.525 - 6.525 kayan noktada 9.999999999999998 -> tolerans gerekir
    const v = planTrip({ ...base, startSoc: 16.525, segments: [flat(29)], stations: [] });
    expect(v).toMatchObject({ ok: true, stops: [] });
    if (v.ok) expect(v.arrivalSoc).toBeCloseTo(10, 9);
  });

  it('geride kalan istasyon yedek olabilir', () => {
    const r = planTrip({
      ...base,
      vehicle: { ...testVehicle, verified: true },
      segments: [flat(400)],
      stations: [station('A', 250), station('B', 270)],
    });
    if (!r.ok) throw new Error(r.suggestion);
    expect(r.stops).toHaveLength(1);
    expect(r.stops[0].station.id).toBe('B');
    expect(r.stops[0].backup?.id).toBe('A');
    expect(r.stops[0].warning).toBeNull();
  });

  it('diğer geçersiz girdiler reddedilir', () => {
    const ok: PlanInput = { ...base, segments: [flat(100)], stations: [] };
    const bad: Partial<PlanInput>[] = [
      { minArrivalSoc: NaN },
      { minArrivalSoc: 101 },
      { loadKg: -1 },
      { stopReserveSoc: NaN },
      { segments: [flat(-10)] },
      { segments: [flat(100, { speedKmh: 0 })] },
      { preference: 'cheapest' as never },
      { vehicle: { ...testVehicle, usableKwh: 0 } },
    ];
    for (const over of bad) expect(planTrip({ ...ok, ...over })).toMatchObject({ ok: false, reason: 'invalid_input' });
  });
});
