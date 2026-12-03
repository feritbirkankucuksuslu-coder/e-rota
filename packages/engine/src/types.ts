export type Connector = 'CCS2' | 'Type2' | 'CHAdeMO';

export interface Vehicle {
  id: string;
  name: string;
  usableKwh: number;
  whPerKm90: number;
  massKg: number;
  maxDcKw: number;
  connectors: Connector[];
  chargeCurve: [soc: number, kw: number][]; // soc artan, 0..100
  source: string;
  verified: boolean;
}

export interface Segment {
  distanceKm: number;
  speedKmh: number;
  climbM: number;
  descentM: number;
  tempC: number;
}

export interface Station {
  id: string;
  name: string;
  operator: string | null;
  lat: number;
  lon: number;
  powerKw: number | null;
  connectors: Connector[];
  source: 'osm' | 'epdk' | 'ocm';
  updatedAt: string;
}

export interface RouteStation {
  station: Station;
  atKm: number;
  detourKm: number; // tek yön
}
