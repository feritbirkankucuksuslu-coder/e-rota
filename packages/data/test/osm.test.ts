import { describe, expect, it } from 'vitest';
import { coverage } from '../src/coverage.js';
import { parseOverpass } from '../src/osm.js';

const raw = { elements: [
  { type: 'node', id: 1, lat: 40, lon: 30, tags: { amenity: 'charging_station', operator: 'X', 'socket:type2_combo': '2', 'socket:type2_combo:output': '180 kW' } },
  { type: 'way', id: 2, center: { lat: 39, lon: 32 }, tags: { amenity: 'charging_station', 'socket:type2': 'yes', 'socket:chademo': 'no', 'charging_station:output': 'bilinmiyor' } },
  { type: 'node', id: 3, tags: { amenity: 'charging_station' } },
] };

const station = (tags: Record<string, string>) =>
  parseOverpass({ elements: [{ type: 'node', id: 9, lat: 41, lon: 29, tags: { amenity: 'charging_station', ...tags } }] }, '2026-12-03')[0]!;

describe('parseOverpass', () => {
  it('düğüm ve yolları istasyona çevirir, koordinatsızı atlar', () => {
    const s = parseOverpass(raw, '2026-12-03');
    expect(s).toHaveLength(2);
    expect(s[0]).toMatchObject({ id: 'osm:node/1', powerKw: 180, connectors: ['CCS2'], operator: 'X', source: 'osm' });
    expect(s[1]).toMatchObject({ id: 'osm:way/2', lat: 39, lon: 32, powerKw: null, connectors: ['Type2'], operator: null, updatedAt: '2026-12-03' });
    expect(coverage(s)).toEqual({ total: 2, withConnector: 2, withPower: 1, usableDc: 1 });
  });

  it('elements yoksa hata verir', () => {
    expect(() => parseOverpass({ remark: 'timeout' }, '2026-12-03')).toThrow();
    expect(() => parseOverpass(null, '2026-12-03')).toThrow();
  });

  it('yarım kalan sorgu sonucunu reddeder', () => {
    expect(() => parseOverpass({ ...raw, remark: 'runtime error: Query timed out' }, '2026-12-03')).toThrow();
  });

  it('no ve 0 soketleri ve onların gücünü saymaz', () => {
    expect(station({ 'socket:type2_combo': '0', 'socket:type2_combo:output': '300 kW', 'socket:chademo': 'no' }))
      .toMatchObject({ connectors: [], powerKw: null });
  });

  it('okunabilen güçlerin en büyüğünü alır', () => {
    expect(station({ 'socket:type2': '2', 'socket:type2:output': '22 kW', 'socket:chademo': '1', 'socket:chademo:output': '50kW', 'charging_station:output': '60 kW;120,5 kW' }).powerKw).toBe(120.5);
  });

  it('birimsiz veya kW olmayan gücü okunamaz sayar', () => {
    expect(station({ 'socket:type2': '1', 'socket:type2:output': '22', 'charging_station:output': '22 kVA' }).powerKw).toBeNull();
  });
});

describe('coverage', () => {
  it('50 kW altı CCS2 ve CCS2 olmayan hızlı istasyon kullanılabilir DC sayılmaz', () => {
    const list = [
      station({ 'socket:type2_combo': '1', 'socket:type2_combo:output': '49 kW' }),
      station({ 'socket:chademo': '1', 'socket:chademo:output': '100 kW' }),
      station({ 'socket:type2_combo': '1', 'socket:type2_combo:output': '50 kW' }),
    ];
    expect(coverage(list)).toEqual({ total: 3, withConnector: 3, withPower: 3, usableDc: 1 });
  });
});
