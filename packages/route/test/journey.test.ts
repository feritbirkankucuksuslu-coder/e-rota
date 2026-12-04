import { describe, expect, it } from 'vitest';
import { loadVehicles } from '@e-rota/engine';
import type { Station } from '@e-rota/engine';
import { JourneyError, planJourney } from '../src/journey.js';
import type { Elevation } from '../src/elevation.js';
import type { Router, RouteResult } from '../src/router.js';

const vehicle = loadVehicles()[0];
const route: RouteResult = {
  line: [{ lat: 40, lon: 30 }, { lat: 40.2, lon: 30 }],
  distanceKm: 22.2,
  speeds: [{ fromKm: 0, toKm: 22.2, speedKmh: 90 }],
};
const router: Router = { route: async () => route };
const flat: Elevation = { sample: async (p) => p.map(() => 100) };
const station: Station = { id: 's', name: 's', operator: null, lat: 40.1, lon: 30, powerKw: 150, connectors: ['CCS2'], source: 'osm', updatedAt: '2026-01-01' };
const req = {
  from: route.line[0], to: route.line[1], vehicle, stations: [station],
  startSoc: 90, minArrivalSoc: 10, loadKg: 0, tempC: 20, cruiseKmh: 110,
};

describe('planJourney', () => {
  it('kısa güzergâhta iki seçenek de ok', async () => {
    const r = await planJourney(req, { router, elevation: flat });
    expect(r.route).toBe(route);
    expect(r.options.map((o) => o.key)).toEqual(['fastest', 'fewest']);
    for (const o of r.options) expect(o.result.ok).toBe(true);
  });
  it('500 m aralıkla örnekler (son nokta dahil)', async () => {
    let n = 0;
    await planJourney(req, { router, elevation: { sample: async (p) => { n = p.length; return p.map(() => 0); } } });
    expect(n).toBeGreaterThanOrEqual(Math.ceil(22.2 / 0.5));
    expect(n).toBeLessThanOrEqual(Math.ceil(22.2 / 0.5) + 2);
  });
  it('yükseklik hatasında reddeder', async () => {
    const bad: Elevation = { sample: async () => { throw new JourneyError('Yükseklik verisi alınamadı.'); } };
    await expect(planJourney(req, { router, elevation: bad })).rejects.toBeInstanceOf(JourneyError);
  });
  it('beklenmeyen yükseklik hatası da JourneyError olur', async () => {
    const bad: Elevation = { sample: async () => { throw new Error('boom'); } };
    await expect(planJourney(req, { router, elevation: bad })).rejects.toBeInstanceOf(JourneyError);
  });
  it('eksik yükseklik sayısı JourneyError', async () => {
    await expect(planJourney(req, { router, elevation: { sample: async () => [1] } })).rejects.toBeInstanceOf(JourneyError);
  });
  it('yönlendirici hatası aynen yükselir', async () => {
    const bad: Router = { route: async () => { throw new JourneyError('Rota hizmetine ulaşılamadı.'); } };
    await expect(planJourney(req, { router: bad, elevation: flat })).rejects.toBeInstanceOf(JourneyError);
  });
});
