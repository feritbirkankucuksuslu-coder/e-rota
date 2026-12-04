import { JourneyError } from './errors.js';
import { type LatLon, cumulativeKm, decodePolyline } from './geo.js';
import type { SpeedSpan } from './segments.js';

export type RouteResult = { line: LatLon[]; distanceKm: number; speeds: SpeedSpan[] };
export interface Router {
  route(from: LatLon, to: LatLon): Promise<RouteResult>;
}

type FetchFn = typeof fetch;
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const bad = () => new JourneyError('Rota hizmetinden geçersiz yanıt geldi.');

/** Adres boşsa null: rota hizmeti ayarlanmamıştır. Varsayılan adres yoktur. */
export function valhallaRouter(baseUrl: string, fetchFn: FetchFn = fetch): Router | null {
  const base = baseUrl.trim().replace(/\/+$/, '');
  if (!base) return null;
  return {
    async route(from, to) {
      let res: Response;
      try {
        res = await fetchFn(`${base}/route`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            locations: [{ lat: from.lat, lon: from.lon }, { lat: to.lat, lon: to.lon }],
            costing: 'auto',
            units: 'kilometers',
            directions_options: { units: 'kilometers' },
          }),
        });
      } catch {
        throw new JourneyError('Rota hizmetine ulaşılamadı. İnternet bağlantınızı ve hizmet adresini kontrol edin.');
      }
      if (!res.ok) throw new JourneyError(`Rota hizmeti hata verdi (HTTP ${res.status}).`);
      let body: any;
      try {
        body = await res.json();
      } catch {
        throw bad();
      }
      const leg = body?.trip?.legs?.[0];
      const length = body?.trip?.summary?.length;
      if (typeof leg?.shape !== 'string' || !Array.isArray(leg.maneuvers) || !isNum(length)) throw bad();
      const line = decodePolyline(leg.shape, 6);
      if (line.length < 2) throw bad();
      const cum = cumulativeKm(line);
      const speeds: SpeedSpan[] = [];
      for (const m of leg.maneuvers) {
        const b = m?.begin_shape_index;
        const e = m?.end_shape_index;
        if (!isNum(m?.length) || !isNum(m?.time) || !Number.isInteger(b) || !Number.isInteger(e)) throw bad();
        if (b < 0 || e >= line.length || e <= b || m.time <= 0 || m.length <= 0) continue;
        speeds.push({ fromKm: cum[b], toKm: cum[e], speedKmh: m.length / (m.time / 3600) });
      }
      return { line, distanceKm: length, speeds };
    },
  };
}
