import type { RouteStation, Station } from '@e-rota/engine';
import { describe, expect, it } from 'vitest';
import { thinStations } from '../src/thin.js';

const rs = (id: string, atKm: number, powerKw: number | null, detourKm = 0, connectors: Station['connectors'] = ['CCS2']): RouteStation => ({
  station: { id, name: id, operator: null, lat: 0, lon: 0, powerKw, connectors, source: 'osm', updatedAt: '2026-01-01' },
  atKm,
  detourKm,
});
const car = { connectors: ['CCS2'] as Station['connectors'] };

describe('thinStations', () => {
  it('araçla uyumsuz veya gücü olmayan istasyonları atar', () => {
    const out = thinStations([rs('a', 10, 60, 0, ['CHAdeMO']), rs('b', 20, null), rs('c', 30, 0), rs('d', 40, 50)], car);
    expect(out.map((r) => r.station.id)).toEqual(['d']);
  });
  it('her dilimde en güçlüyü, eşitlikte en az sapanı tutar', () => {
    const out = thinStations([rs('a', 1, 50), rs('b', 2, 150, 3), rs('c', 3, 150, 1), rs('d', 12, 22)], car, 5);
    expect(out.map((r) => r.station.id)).toEqual(['c', 'd']);
  });
  it('yoğun girdide aday sayısı sınırlı kalır ve atKm sıralıdır', () => {
    const many = Array.from({ length: 2000 }, (_, i) => rs(`s${i}`, ((i * 7919) % 2000) * 0.4, 50 + (i % 100)));
    const out = thinStations(many, car);
    expect(out.length).toBeLessThanOrEqual(151);
    expect(out.length).toBeGreaterThan(100);
    for (let i = 1; i < out.length; i++) expect(out[i].atKm).toBeGreaterThanOrEqual(out[i - 1].atKm);
  });
  it('seyrek girdiye dokunmaz', () => {
    const input = [rs('a', 0, 60), rs('b', 50, 60), rs('c', 120, 60)];
    expect(thinStations(input, car).map((r) => r.station.id)).toEqual(['a', 'b', 'c']);
  });
});
