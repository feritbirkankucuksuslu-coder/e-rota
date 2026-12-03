import { JourneyError } from './errors.js';
import type { LatLon } from './geo.js';

export interface Elevation {
  sample(points: LatLon[]): Promise<number[]>;
}
export type DecodePng = (bytes: ArrayBuffer) => { width: number; data: Uint8Array | Uint16Array; channels: number };

const Z = 10;
const N = 2 ** Z;
const TILE_URL = (x: number, y: number) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`;

type Decoded = ReturnType<DecodePng>;

export function terrariumElevation(decodePng: DecodePng, fetchFn: typeof fetch = fetch): Elevation {
  const fail = () => new JourneyError('Yükseklik verisi alınamadı. Rota planlanamıyor.');
  const load = async (x: number, y: number): Promise<Decoded> => {
    let res: Response;
    try {
      res = await fetchFn(TILE_URL(x, y));
    } catch {
      throw fail();
    }
    if (!res.ok) throw fail();
    try {
      const t = decodePng(await res.arrayBuffer());
      if (!(t.width > 0) || t.channels < 3) throw new Error('geçersiz karo');
      return t;
    } catch {
      throw new JourneyError('Yükseklik karosu çözülemedi. Rota planlanamıyor.');
    }
  };

  return {
    async sample(points) {
      const refs = points.map((p) => {
        const fx = ((p.lon + 180) / 360) * N;
        const lat = (Math.max(-85.0511, Math.min(85.0511, p.lat)) * Math.PI) / 180;
        const fy = ((1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2) * N;
        const tx = Math.min(N - 1, Math.max(0, Math.floor(fx)));
        const ty = Math.min(N - 1, Math.max(0, Math.floor(fy)));
        return { tx, ty, u: fx - tx, v: fy - ty };
      });
      const tiles = new Map<string, Promise<Decoded>>();
      for (const r of refs) {
        const k = `${r.tx}/${r.ty}`;
        if (!tiles.has(k)) tiles.set(k, load(r.tx, r.ty));
      }
      const keys = [...tiles.keys()];
      const loaded = await Promise.all(keys.map((k) => tiles.get(k)!));
      const byKey = new Map(keys.map((k, i) => [k, loaded[i]]));
      return refs.map((r) => {
        const t = byKey.get(`${r.tx}/${r.ty}`)!;
        const px = Math.min(t.width - 1, Math.floor(r.u * t.width));
        const py = Math.min(t.width - 1, Math.floor(r.v * t.width));
        const i = (py * t.width + px) * t.channels;
        const shift = t.data instanceof Uint16Array ? 8 : 0;
        const R = t.data[i] >> shift;
        const G = t.data[i + 1] >> shift;
        const B = t.data[i + 2] >> shift;
        if (i + 2 >= t.data.length) throw fail();
        return R * 256 + G + B / 256 - 32768;
      });
    },
  };
}
