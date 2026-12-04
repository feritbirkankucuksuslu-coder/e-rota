import { describe, expect, it } from 'vitest';
import { parseEpdkRows, type EpdkRow } from '../src/epdk.js';

const AT = '2026-12-03T00:00:00.000Z';
const row = (p: Partial<EpdkRow>): EpdkRow => ({
  il: 'ANKARA', konum: '39.9, 32.8', kw: 60, akim: 'DC', soket: 'CCS2', marka: 'Eşarj', firma: 'Eşarj A.Ş.', ...p,
});

describe('parseEpdkRows', () => {
  it('aynı konumdaki soketler tek istasyon olur', () => {
    const s = parseEpdkRows([row({}), row({ soket: 'CHAdeMO', kw: 50 }), row({ konum: '40.1, 33.0' })], AT);
    expect(s).toHaveLength(2);
    expect(s[0]).toMatchObject({ id: 'epdk:39.900000,32.800000', lat: 39.9, lon: 32.8, source: 'epdk', updatedAt: AT });
    expect(s[0].connectors.sort()).toEqual(['CCS2', 'CHAdeMO']);
  });
  it('ad marka · il, işletmeci firma ünvanı', () => {
    const [s] = parseEpdkRows([row({ marka: 'Voltrun', il: 'İZMİR', firma: 'Voltrun Enerji' })], AT);
    expect(s.name).toBe('Voltrun · İZMİR');
    expect(s.operator).toBe('Voltrun Enerji');
  });
  it('marka yoksa genel ad, firma yoksa null', () => {
    const [s] = parseEpdkRows([row({ marka: null, firma: null })], AT);
    expect(s.name).toBe('Şarj istasyonu · ANKARA');
    expect(s.operator).toBeNull();
  });
  it('güç: DC soket varsa DC en büyüğü, yoksa tümünün en büyüğü', () => {
    const [a] = parseEpdkRows([row({ kw: 120 }), row({ akim: 'AC', soket: 'Type 2', kw: 180 })], AT);
    expect(a.powerKw).toBe(120);
    const [b] = parseEpdkRows([row({ akim: 'AC', soket: 'Type 2', kw: 22 }), row({ akim: 'AC', soket: 'Type 2', kw: 11 })], AT);
    expect(b.powerKw).toBe(22);
    expect(b.connectors).toEqual(['Type2']);
  });
  it('güç okunamazsa null', () => {
    const [s] = parseEpdkRows([row({ kw: null })], AT);
    expect(s.powerKw).toBeNull();
  });
  it('bozuk veya aralık dışı konum atlanır, bilinmeyen soket yok sayılır', () => {
    const s = parseEpdkRows([row({ konum: '' }), row({ konum: 'abc' }), row({ konum: '95, 30' }), row({ soket: 'Schuko' })], AT);
    expect(s).toHaveLength(1);
    expect(s[0].connectors).toEqual([]);
  });
  it('en sık geçen marka ad olur', () => {
    const [s] = parseEpdkRows([row({ marka: 'A' }), row({ marka: 'B' }), row({ marka: 'B' })], AT);
    expect(s.name).toBe('B · ANKARA');
  });
});
