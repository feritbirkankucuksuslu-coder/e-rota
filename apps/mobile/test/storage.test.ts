import type { Station } from '@e-rota/engine';
import { describe, expect, it } from 'vitest';
import { PLAN_KEY, type SavedPlan, loadPlan, parseSavedPlan, savePlan } from '../src/storage.js';

const station: Station = { id: 's1', name: 'A', operator: null, lat: 40, lon: 30, powerKw: 120, connectors: ['CCS2'], source: 'osm', updatedAt: '2026-12-01' };
const valid: SavedPlan = {
  v: 1,
  savedAt: '2026-12-03T10:00:00.000Z',
  sample: false,
  fromName: 'İstanbul',
  toName: 'Ankara',
  from: { lat: 41, lon: 29 },
  to: { lat: 39.9, lon: 32.8 },
  vehicleId: 'togg-t10x-uzun-menzil-rwd',
  vehicleVerified: false,
  startSoc: 90,
  minArrivalSoc: 10,
  loadKg: 150,
  tempC: 15,
  cruiseKmh: 110,
  distanceKm: 450,
  line: [{ lat: 41, lon: 29 }, { lat: 39.9, lon: 32.8 }],
  options: [
    {
      key: 'fastest',
      result: {
        ok: true,
        stops: [{ station, atKm: 200, arriveSoc: 25, departSoc: 80, chargeMin: 22, backup: null, warning: 'no_backup' }],
        arrivalSoc: 30,
        totalMinutes: 300,
      },
    },
    { key: 'fewest', result: { ok: false, reason: 'unreachable', suggestion: 'Daha yüksek şarjla başlayın.' } },
  ],
};

describe('parseSavedPlan', () => {
  it('null → null', () => expect(parseSavedPlan(null)).toBeNull());
  it('bozuk JSON → null', () => expect(parseSavedPlan('{')).toBeNull());
  it('eski sürüm → null', () => expect(parseSavedPlan('{"v":0}')).toBeNull());
  it('geçerli kayıt geri okunur', () => expect(parseSavedPlan(JSON.stringify(valid))).toEqual(valid));
  it('eksik alanlı kayıt → null', () => {
    const broken = JSON.parse(JSON.stringify(valid));
    delete broken.options[0].result.stops[0].station.lat;
    expect(parseSavedPlan(JSON.stringify(broken))).toBeNull();
  });
  it('JSON ama nesne değil → null', () => {
    expect(parseSavedPlan('42')).toBeNull();
    expect(parseSavedPlan('null')).toBeNull();
    expect(parseSavedPlan('[]')).toBeNull();
  });
});

describe('loadPlan / savePlan', () => {
  const memory = () => {
    const m = new Map<string, string>();
    return { getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => void m.set(k, v), m };
  };
  it('kaydedip geri okur', async () => {
    const s = memory();
    await savePlan(s, valid);
    expect(await loadPlan(s)).toEqual(valid);
  });
  it('bozuk kayıt açılışı düşürmez', async () => {
    const s = memory();
    s.m.set(PLAN_KEY, '{');
    expect(await loadPlan(s)).toBeNull();
  });
  it('depolama hata verirse null', async () => {
    const s = { getItem: async () => { throw new Error('disk'); }, setItem: async () => {} };
    expect(await loadPlan(s)).toBeNull();
  });
});
