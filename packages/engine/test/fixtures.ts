import type { RouteStation, Segment, Station, Vehicle } from '../src/types.js';

export const testVehicle: Vehicle = {
  id: 'test-vehicle',
  name: 'Test Vehicle',
  usableKwh: 80,
  whPerKm90: 180,
  massKg: 2000,
  maxDcKw: 100,
  connectors: ['CCS2'],
  chargeCurve: [
    [0, 100],
    [100, 100],
  ],
  source: 'test',
  verified: false,
};

export function flat(km: number, over: Partial<Segment> = {}): Segment {
  return {
    distanceKm: km,
    speedKmh: 90,
    climbM: 0,
    descentM: 0,
    tempC: 20,
    ...over,
  };
}

export function station(id: string, atKm: number, over: Partial<Station> = {}): RouteStation {
  return {
    station: {
      id,
      name: id,
      operator: null,
      lat: 0,
      lon: 0,
      powerKw: 100,
      connectors: ['CCS2'],
      source: 'osm',
      updatedAt: '2026-01-01T00:00:00Z',
      ...over,
    },
    atKm,
    detourKm: 0,
  };
}
