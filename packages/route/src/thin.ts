import type { RouteStation, Vehicle } from '@e-rota/engine';

const MAX_BUCKETS = 150;
const MIN_BUCKET_KM = 5;

/**
 * Planlayıcıya gidecek aday istasyonları seyreltir: araçla uyumsuzları atar,
 * rotayı km dilimlerine böler ve her dilimde en güçlü (eşitse en az sapan) istasyonu tutar.
 * Böylece binlerce istasyonlu koridorda da planlama hızlı kalır.
 */
export function thinStations(matched: RouteStation[], vehicle: Pick<Vehicle, 'connectors'>, bucketKm?: number): RouteStation[] {
  const ok = matched.filter(
    (m) => (m.station.powerKw ?? 0) > 0 && m.station.connectors.some((c) => vehicle.connectors.includes(c)),
  );
  if (!ok.length) return [];
  const totalKm = Math.max(...ok.map((m) => m.atKm));
  const width = bucketKm ?? Math.max(MIN_BUCKET_KM, totalKm / MAX_BUCKETS);
  const best = new Map<number, RouteStation>();
  for (const m of ok) {
    const b = Math.floor(m.atKm / width);
    const cur = best.get(b);
    const p = m.station.powerKw ?? 0;
    const cp = cur?.station.powerKw ?? 0;
    if (!cur || p > cp || (p === cp && m.detourKm < cur.detourKm)) best.set(b, m);
  }
  return [...best.values()].sort((a, b) => a.atKm - b.atKm);
}
