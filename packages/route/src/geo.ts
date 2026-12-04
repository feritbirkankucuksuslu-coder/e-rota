export type LatLon = { lat: number; lon: number };

const R = 6371.0088;
const rad = (d: number) => (d * Math.PI) / 180;

export function haversineKm(a: LatLon, b: LatLon): number {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function cumulativeKm(line: LatLon[]): number[] {
  const out: number[] = [];
  let acc = 0;
  for (let i = 0; i < line.length; i++) {
    if (i > 0) acc += haversineKm(line[i - 1], line[i]);
    out.push(acc);
  }
  return out;
}

export function pointAtKm(line: LatLon[], km: number): LatLon {
  if (line.length === 0) throw new Error('boş güzergâh');
  const cum = cumulativeKm(line);
  if (km <= 0) return line[0];
  if (km >= cum[cum.length - 1]) return line[line.length - 1];
  let i = 1;
  while (cum[i] < km) i++;
  const span = cum[i] - cum[i - 1];
  const t = span === 0 ? 0 : (km - cum[i - 1]) / span;
  return {
    lat: line[i - 1].lat + (line[i].lat - line[i - 1].lat) * t,
    lon: line[i - 1].lon + (line[i].lon - line[i - 1].lon) * t,
  };
}

export function decodePolyline(encoded: string, precision = 6): LatLon[] {
  const f = 10 ** precision;
  const out: LatLon[] = [];
  let i = 0;
  let lat = 0;
  let lon = 0;
  const next = (): number => {
    let result = 0;
    let shift = 0;
    let b: number;
    do {
      b = encoded.charCodeAt(i++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  while (i < encoded.length) {
    lat += next();
    lon += next();
    out.push({ lat: lat / f, lon: lon / f });
  }
  return out;
}
