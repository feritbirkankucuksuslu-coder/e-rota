import { describe, expect, it, vi } from 'vitest';
import { JourneyError } from '../src/journey.js';
import { valhallaRouter } from '../src/router.js';

// polyline6 kodlayıcı (yalnız test için)
function enc(points: [number, number][]): string {
  let pl = 0, po = 0, out = '';
  const put = (v: number) => {
    let n = v < 0 ? ~(v << 1) : v << 1;
    while (n >= 0x20) { out += String.fromCharCode((0x20 | (n & 0x1f)) + 63); n >>= 5; }
    out += String.fromCharCode(n + 63);
  };
  for (const [la, lo] of points) {
    const a = Math.round(la * 1e6), b = Math.round(lo * 1e6);
    put(a - pl); put(b - po); pl = a; po = b;
  }
  return out;
}
const shape = enc([[40, 30], [40.1, 30], [40.2, 30]]);
const body = {
  trip: { summary: { length: 22.2 }, legs: [{ shape, maneuvers: [
    { length: 11.1, time: 400, begin_shape_index: 0, end_shape_index: 1 },
    { length: 11.1, time: 300, begin_shape_index: 1, end_shape_index: 2 },
  ] }] },
};
const ok = (b: unknown) => vi.fn(async () => ({ ok: true, status: 200, json: async () => b }) as unknown as Response);
const A = { lat: 40, lon: 30 }, B = { lat: 40.2, lon: 30 };

describe('valhallaRouter', () => {
  it('boş adres null döner', () => {
    expect(valhallaRouter('')).toBeNull();
    expect(valhallaRouter('   ')).toBeNull();
  });
  it('yanıtı çözer', async () => {
    const f = ok(body);
    const r = await valhallaRouter('http://v.test/', f)!.route(A, B);
    expect(r.line).toHaveLength(3);
    expect(r.line[1].lat).toBeCloseTo(40.1, 5);
    expect(r.distanceKm).toBeCloseTo(22.2, 5);
    expect(r.speeds).toHaveLength(2);
    expect(r.speeds[0].fromKm).toBeCloseTo(0, 5);
    expect(r.speeds[0].toKm).toBeCloseTo(11.1, 0);
    expect(r.speeds[0].speedKmh).toBeCloseTo(99.9, 5);
    expect(r.speeds[1].speedKmh).toBeCloseTo(133.2, 5);
    expect(r.speeds[1].fromKm).toBeCloseTo(r.speeds[0].toKm, 9);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://v.test/route');
    expect(init.method).toBe('POST');
    const sent = JSON.parse(init.body as string);
    expect(sent.costing).toBe('auto');
    expect(sent.directions_options.units).toBe('kilometers');
  });
  it('HTTP 500 JourneyError', async () => {
    const f = vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) }) as unknown as Response);
    await expect(valhallaRouter('http://v.test', f)!.route(A, B)).rejects.toBeInstanceOf(JourneyError);
  });
  it('ağ hatası JourneyError', async () => {
    const f = vi.fn(async () => { throw new TypeError('fetch failed'); });
    await expect(valhallaRouter('http://v.test', f)!.route(A, B)).rejects.toBeInstanceOf(JourneyError);
  });
  it('bozuk yanıt JourneyError', async () => {
    await expect(valhallaRouter('http://v.test', ok({}))!.route(A, B)).rejects.toBeInstanceOf(JourneyError);
  });
  it('JSON olmayan yanıt JourneyError', async () => {
    const f = vi.fn(async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('x'); } }) as unknown as Response);
    await expect(valhallaRouter('http://v.test', f)!.route(A, B)).rejects.toBeInstanceOf(JourneyError);
  });
});
