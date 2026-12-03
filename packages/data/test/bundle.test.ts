import { describe, expect, it } from 'vitest';
import type { Station } from '@e-rota/engine';
import { makeStationFile } from '../src/bundle.js';

const st = (id: string, updatedAt: string, source: Station['source'] = 'osm'): Station => ({
  id, name: id, operator: null, lat: 40, lon: 30, powerKw: 50, connectors: ['CCS2'], source, updatedAt,
});

describe('makeStationFile', () => {
  it('atıf, lisans ve en yeni updatedAt', () => {
    const f = makeStationFile([st('a', '2026-01-01T00:00:00Z'), st('b', '2026-03-01T00:00:00Z'), st('c', '2026-02-01T00:00:00Z')]);
    expect(f.attribution).toBe('© OpenStreetMap contributors (ODbL)');
    expect(f.license).toBe('ODbL-1.0');
    expect(f.licenseUrl).toBe('https://opendatacommons.org/licenses/odbl/1-0/');
    expect(f.fetchedAt).toBe('2026-03-01T00:00:00Z');
    expect(f.stations).toHaveLength(3);
  });
  it('EPDK kaynağı EPDK atfı alır', () => {
    const f = makeStationFile([st('a', '2026-12-03T00:00:00.000Z', 'epdk')]);
    expect(f.attribution).toBe('Kaynak: EPDK Şarj@TR (kamuya açık veri)');
    expect(f.license).toBe('EPDK-kamuya-acik');
    expect(f.licenseUrl).toBe('https://apigateway.epdk.gov.tr/sarjIstasyonlari');
  });
  it('karışık kaynak reddedilir', () => {
    expect(() => makeStationFile([st('a', '2026-01-01T00:00:00Z'), st('b', '2026-01-01T00:00:00Z', 'epdk')])).toThrow();
  });
  it('boş liste hata verir', () => {
    expect(() => makeStationFile([])).toThrow();
  });
});
