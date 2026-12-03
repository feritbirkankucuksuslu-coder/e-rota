import { describe, expect, it, vi } from 'vitest';
import { terrariumElevation } from '../src/elevation.js';
import { JourneyError } from '../src/journey.js';

const tile = (status = 200) => vi.fn(async () => ({ ok: status === 200, status, arrayBuffer: async () => new ArrayBuffer(8) }) as unknown as Response);
const flat = (r: number, g: number, b: number) => () => {
  const data = new Uint8Array(256 * 256 * 3);
  for (let i = 0; i < data.length; i += 3) { data[i] = r; data[i + 1] = g; data[i + 2] = b; }
  return { width: 256, data, channels: 3 };
};

describe('terrariumElevation', () => {
  it('(128,0,0) 0 m ve karo başına tek istek', async () => {
    const f = tile();
    const e = terrariumElevation(flat(128, 0, 0), f);
    const out = await e.sample([{ lat: 40, lon: 30 }, { lat: 40.0001, lon: 30.0001 }, { lat: 40.0002, lon: 30.0002 }]);
    expect(out).toEqual([0, 0, 0]);
    expect(f).toHaveBeenCalledTimes(1);
    expect((f.mock.calls[0] as unknown as [string])[0]).toMatch(/^https:\/\/s3\.amazonaws\.com\/elevation-tiles-prod\/terrarium\/10\/\d+\/\d+\.png$/);
  });
  it('yüksekliği R*256+G+B/256-32768 ile hesaplar', async () => {
    const e = terrariumElevation(flat(131, 232, 128), tile());
    expect((await e.sample([{ lat: 40, lon: 30 }]))[0]).toBeCloseTo(3 * 256 + 232 + 0.5, 5);
  });
  it('farklı karolar ayrı istenir', async () => {
    const f = tile();
    await terrariumElevation(flat(128, 0, 0), f).sample([{ lat: 40, lon: 30 }, { lat: 41, lon: 33 }]);
    expect(f).toHaveBeenCalledTimes(2);
  });
  it('karo 404 JourneyError', async () => {
    await expect(terrariumElevation(flat(128, 0, 0), tile(404)).sample([{ lat: 40, lon: 30 }])).rejects.toBeInstanceOf(JourneyError);
  });
  it('ağ hatası JourneyError', async () => {
    const f = vi.fn(async () => { throw new TypeError('x'); });
    await expect(terrariumElevation(flat(128, 0, 0), f).sample([{ lat: 40, lon: 30 }])).rejects.toBeInstanceOf(JourneyError);
  });
  it('çözme hatası JourneyError', async () => {
    const bad = () => { throw new Error('png'); };
    await expect(terrariumElevation(bad, tile()).sample([{ lat: 40, lon: 30 }])).rejects.toBeInstanceOf(JourneyError);
  });
});
