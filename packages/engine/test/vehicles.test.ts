import { describe, expect, it } from 'vitest';
import { loadVehicles, validateVehicle } from '../src/index.js';
import { testVehicle } from './fixtures.js';

describe('validateVehicle', () => {
  it('geçerli aracı aynen döndürür', () => {
    expect(validateVehicle(testVehicle)).toEqual(testVehicle);
  });

  it.each([
    ['id', ''],
    ['name', 5],
    ['usableKwh', 0],
    ['whPerKm90', -1],
    ['massKg', Number.NaN],
    ['maxDcKw', '100'],
    ['connectors', []],
    ['connectors', ['Schuko']],
    ['source', ''],
    ['verified', 'false'],
    ['chargeCurve', []],
    ['chargeCurve', [[50, 100], [10, 100]]],
    ['chargeCurve', [[10, 100], [10, 90]]],
    ['chargeCurve', [[0, 100], [101, 100]]],
    ['chargeCurve', [[0, 0]]],
    ['chargeCurve', [[0]]],
  ])('geçersiz %s alanını adıyla reddeder: %j', (field, value) => {
    expect(() => validateVehicle({ ...testVehicle, [field]: value })).toThrow(new RegExp(field));
  });

  it('nesne olmayan girdiyi reddeder', () => {
    expect(() => validateVehicle(null)).toThrow(/Araç/);
  });
});

describe('loadVehicles', () => {
  const all = loadVehicles();

  it('en az 5 araç, hepsi doğrulanmamış, https kaynaklı ve tekil kimlikli', () => {
    expect(all.length).toBeGreaterThanOrEqual(5);
    expect(all.every((v) => v.verified === false && v.source.startsWith('https://'))).toBe(true);
    expect(new Set(all.map((v) => v.id)).size).toBe(all.length);
  });

  it('Togg T10X ve Tesla Model Y katalogda', () => {
    const names = all.map((v) => v.name).join('|');
    expect(names).toMatch(/Togg T10X/);
    expect(names).toMatch(/Tesla Model Y/);
  });

  it('hiçbir şarj eğrisi noktası maxDcKw değerini aşmaz', () => {
    for (const v of all) {
      expect(Math.max(...v.chargeCurve.map(([, kw]) => kw))).toBeLessThanOrEqual(v.maxDcKw);
    }
  });

  it('Togg kullanılabilir kapasitesi nominalin (88.5) altında muhafazakâr tahmindir', () => {
    const togg = all.find((v) => v.id === 'togg-t10x-uzun-menzil-rwd');
    expect(togg?.usableKwh).toBe(84);
    expect(togg?.whPerKm90).toBe(169);
  });

  it.each([
    'togg-t10x-uzun-menzil-rwd',
    'tesla-model-y-long-range-dual-motor-2022',
    'mg4-ev-long-range-2022',
    'renault-megane-e-tech-ev60-2022',
  ])('%s eğrisi muhafazakâr tahmin kuralına uyar', (id) => {
    const v = all.find((x) => x.id === id)!;
    const rule = [[0, 50], [20, 70], [50, 55], [80, 30], [100, 8]] as const;
    expect(v.chargeCurve).toEqual(rule.map(([soc, pct]) => [soc, Math.floor((v.maxDcKw * pct) / 100)]));
  });
});
