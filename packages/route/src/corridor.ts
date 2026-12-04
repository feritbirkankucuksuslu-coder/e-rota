import type { RouteStation, Station } from '@e-rota/engine';
import { type LatLon, cumulativeKm, haversineKm } from './geo.js';

const DETOUR_FACTOR = 1.4;

/** Noktanın çizgiye en yakın izdüşümü (yerel düzlemsel yaklaşım). */
function project(line: LatLon[], cum: number[], p: LatLon): { atKm: number; offKm: number } {
  let best = { atKm: 0, offKm: Infinity };
  if (line.length === 1) return { atKm: 0, offKm: haversineKm(line[0], p) };
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const kx = Math.cos((p.lat * Math.PI) / 180);
    const ax = 0;
    const bx = (b.lon - a.lon) * kx;
    const by = b.lat - a.lat;
    const px = (p.lon - a.lon) * kx;
    const py = p.lat - a.lat;
    const len2 = bx * bx + by * by;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * bx + py * by) / len2));
    const q = { lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t };
    const off = haversineKm(q, p);
    if (off < best.offKm) best = { atKm: cum[i - 1] + (cum[i] - cum[i - 1]) * t, offKm: off };
  }
  return best;
}

export function matchStations(line: LatLon[], stations: Station[], maxOffKm = 5): RouteStation[] {
  if (line.length === 0) return [];
  const cum = cumulativeKm(line);
  const out: RouteStation[] = [];
  for (const s of stations) {
    if (s.powerKw == null || !(s.powerKw > 0)) continue;
    const { atKm, offKm } = project(line, cum, s);
    if (offKm > maxOffKm) continue;
    out.push({ station: s, atKm, detourKm: offKm * DETOUR_FACTOR });
  }
  return out.sort((x, y) => x.atKm - y.atKm);
}
