import { describe, expect, it } from 'vitest';
import { dataAgeDays, formatDuration, formatKm, formatSoc, isDataStale, navigationUrl } from '../src/format.js';

describe('formatDuration', () => {
  it('saat ve dakika', () => expect(formatDuration(264)).toBe('4 sa 24 dk'));
  it('yalnız dakika', () => expect(formatDuration(45)).toBe('45 dk'));
  it('tam saat', () => expect(formatDuration(120)).toBe('2 sa'));
  it('küsuratı yukarı yuvarlar', () => expect(formatDuration(59.2)).toBe('1 sa'));
  it('sıfır ve geçersiz', () => {
    expect(formatDuration(0)).toBe('0 dk');
    expect(formatDuration(Number.NaN)).toBe('—');
  });
});

describe('formatSoc', () => {
  it('aşağı yuvarlar', () => expect(formatSoc(19.99)).toBe('%19'));
  it('tam değer', () => expect(formatSoc(20)).toBe('%20'));
  it('geçersiz', () => expect(formatSoc(Number.NaN)).toBe('—'));
});

describe('formatKm', () => {
  it('tam km', () => expect(formatKm(452.6)).toBe('453 km'));
});

describe('navigationUrl', () => {
  for (const p of ['ios', 'android', 'web'] as const) {
    it(`${p} adresi hedef koordinatı içerir`, () => {
      const url = navigationUrl(39.93312, 32.85974, p);
      expect(url).toContain('39.93312');
      expect(url).toContain('32.85974');
    });
  }
  it('platforma göre farklı şema', () => {
    expect(navigationUrl(1, 2, 'ios')).toMatch(/^https:\/\/maps\.apple\.com\//);
    expect(navigationUrl(1, 2, 'android')).toMatch(/^geo:/);
    expect(navigationUrl(1, 2, 'web')).toMatch(/^https:\/\/www\.google\.com\/maps\/dir\//);
  });
});

describe('veri yaşı', () => {
  const now = new Date('2026-12-03T00:00:00Z');
  it('gün sayısı', () => expect(dataAgeDays('2026-09-04T00:00:00Z', now)).toBe(90));
  it('90 günden eskiyse uyarı', () => {
    expect(isDataStale('2026-09-04T00:00:00Z', now)).toBe(false);
    expect(isDataStale('2026-09-03T00:00:00Z', now)).toBe(true);
  });
  it('okunamayan tarih eski sayılır', () => expect(isDataStale('bozuk', now)).toBe(true));
});
