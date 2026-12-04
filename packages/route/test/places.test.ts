import { describe, it, expect } from 'vitest';
import { PLACES, searchPlaces } from '../src/places.js';

describe('places', () => {
  it('81 yer, hepsi Türkiye sınırları içinde', () => {
    expect(PLACES).toHaveLength(81);
    for (const p of PLACES) {
      expect(p.lat).toBeGreaterThanOrEqual(35.8);
      expect(p.lat).toBeLessThanOrEqual(42.2);
      expect(p.lon).toBeGreaterThanOrEqual(25.6);
      expect(p.lon).toBeLessThanOrEqual(44.9);
    }
    expect(new Set(PLACES.map((p) => p.name)).size).toBe(81);
  });
  it("searchPlaces('istanb') ilk sonuç İstanbul", () => {
    expect(searchPlaces('istanb')[0].name).toBe('İstanbul');
  });
  it('büyük/küçük harf ve aksan duyarsız', () => {
    expect(searchPlaces('IZMIR')[0].name).toBe('İzmir');
    expect(searchPlaces('sanliurfa')[0].name).toBe('Şanlıurfa');
    expect(searchPlaces('ISPARTA')[0].name).toBe('Isparta');
    expect(searchPlaces('')).toEqual([]);
  });
  it('limit uygulanır', () => {
    expect(searchPlaces('a', 3)).toHaveLength(3);
  });
});
