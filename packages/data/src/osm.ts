import type { Connector, Station } from '@e-rota/engine';

const SOCKETS: [tag: string, connector: Connector][] = [
  ['socket:type2_combo', 'CCS2'],
  ['socket:type2', 'Type2'],
  ['socket:chademo', 'CHAdeMO'],
];

interface Element {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string>;
}

/** Metindeki "kW" birimli değerlerin en büyüğü; birim yoksa okunamaz sayılır. */
function maxKw(values: (string | undefined)[]): number | null {
  const found = values.flatMap((v) =>
    [...(v ?? '').matchAll(/(\d+(?:[.,]\d+)?)\s*kw(?![a-z])/gi)].map((m) => Number(m[1]!.replace(',', '.'))),
  ).filter((kw) => kw > 0);
  return found.length ? Math.max(...found) : null;
}

export function parseOverpass(json: unknown, fetchedAt: string): Station[] {
  const body = json as { elements?: unknown; remark?: unknown } | null;
  if (!body || !Array.isArray(body.elements)) {
    throw new Error(`Overpass yanıtında "elements" listesi yok${body?.remark ? `: ${String(body.remark)}` : ''}`);
  }
  // Zaman aşımı veya bellek hatasında Overpass eksik listeyi "remark" ile döndürür.
  if (typeof body.remark === 'string' && body.remark.includes('runtime error')) {
    throw new Error(`Overpass sorgusu yarım kaldı: ${body.remark}`);
  }

  const stations: Station[] = [];
  for (const el of body.elements as Element[]) {
    const tags = el.tags ?? {};
    if (tags.amenity !== 'charging_station') continue;
    const { lat, lon } = el.type === 'way' || el.type === 'relation' ? (el.center ?? {}) : el;
    if (typeof lat !== 'number' || typeof lon !== 'number') continue;

    const present = SOCKETS.filter(([tag]) => {
      const value = tags[tag]?.trim().toLowerCase();
      return value !== undefined && value !== '' && value !== 'no' && value !== '0';
    });

    stations.push({
      id: `osm:${el.type}/${el.id}`,
      name: tags.name ?? tags.operator ?? 'Şarj istasyonu',
      operator: tags.operator ?? null,
      lat,
      lon,
      powerKw: maxKw([...present.map(([tag]) => tags[`${tag}:output`]), tags['charging_station:output']]),
      connectors: present.map(([, connector]) => connector),
      source: 'osm',
      updatedAt: fetchedAt,
    });
  }
  return stations;
}
