import { describe, it, expect } from 'vitest';
import type { Station } from '@e-rota/engine';
import { matchStations } from '../src/corridor.js';

const line = [{ lat: 40, lon: 30 }, { lat: 41, lon: 30 }];
const st = (id: string, lat: number, lon: number, powerKw: number | null): Station => ({
  id, name: id, operator: null, lat, lon, powerKw, connectors: ['CCS2'], source: 'osm', updatedAt: '2026-01-01',
});
// 1 boylam derecesi ~ 85 km (enlem 40.5): 3 km ~ 0.0352°, 8 km ~ 0.094°
describe('matchStations', () => {
  it('3 km uzaktaki istasyon girer, detourKm ≈ 4,2', () => {
    const r = matchStations(line, [st('a', 40.5, 30.0352, 100)]);
    expect(r).toHaveLength(1);
    expect(r[0].detourKm).toBeCloseTo(4.2, 0);
    expect(r[0].atKm).toBeCloseTo(55.6, 0);
  });
  it('8 km uzaktaki istasyon girmez', () => {
    expect(matchStations(line, [st('far', 40.5, 30.094, 100)])).toHaveLength(0);
  });
  it('gücü bilinmeyen (null) veya ≤0 olan girmez', () => {
    const r = matchStations(line, [st('n', 40.5, 30, null), st('z', 40.5, 30, 0), st('neg', 40.5, 30, -5), st('ok', 40.5, 30, 50)]);
    expect(r.map((x) => x.station.id)).toEqual(['ok']);
  });
  it('atKm sıralı döner', () => {
    const r = matchStations(line, [st('b', 40.8, 30, 50), st('a', 40.2, 30, 50)]);
    expect(r.map((x) => x.station.id)).toEqual(['a', 'b']);
  });
});
