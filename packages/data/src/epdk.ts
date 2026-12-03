import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Connector, Station } from '@e-rota/engine';

/** EPDK Şarj@TR "Halka Açık Soketler" tablosunun bir satırı (bir soket). */
export type EpdkRow = {
  il: string;
  konum: string; // "enlem, boylam"
  kw: number | null;
  akim: string; // AC | DC
  soket: string; // CCS2 | Type 2 | CHAdeMO
  marka: string | null;
  firma: string | null;
};

const SOCKETS: Record<string, Connector> = { ccs2: 'CCS2', 'type 2': 'Type2', type2: 'Type2', chademo: 'CHAdeMO' };

function parseLoc(s: string): [number, number] | null {
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(s ?? '');
  if (!m) return null;
  const lat = Number(m[1]);
  const lon = Number(m[2]);
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return [lat, lon];
}

function mostCommon(values: (string | null)[]): string | null {
  const counts = new Map<string, number>();
  for (const v of values) if (v && v.trim()) counts.set(v.trim(), (counts.get(v.trim()) ?? 0) + 1);
  let best: string | null = null;
  let n = 0;
  for (const [k, c] of counts) if (c > n) [best, n] = [k, c];
  return best;
}

function maxOf(values: (number | null)[]): number | null {
  const nums = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);
  return nums.length ? Math.max(...nums) : null;
}

/** Soket satırlarını konuma göre istasyonlara toplar. */
export function parseEpdkRows(rows: EpdkRow[], updatedAt: string): Station[] {
  const groups = new Map<string, { lat: number; lon: number; rows: EpdkRow[] }>();
  for (const r of rows) {
    const loc = parseLoc(r.konum);
    if (!loc) continue;
    const key = `${loc[0].toFixed(6)},${loc[1].toFixed(6)}`;
    const g = groups.get(key) ?? { lat: loc[0], lon: loc[1], rows: [] };
    g.rows.push(r);
    groups.set(key, g);
  }
  return [...groups].map(([key, g]) => {
    const dc = g.rows.filter((r) => r.akim?.trim().toUpperCase() === 'DC');
    const connectors = [...new Set(g.rows.map((r) => SOCKETS[r.soket?.trim().toLowerCase()]).filter(Boolean))];
    const brand = mostCommon(g.rows.map((r) => r.marka)) ?? 'Şarj istasyonu';
    return {
      id: `epdk:${key}`,
      name: `${brand} · ${mostCommon(g.rows.map((r) => r.il)) ?? ''}`.replace(/ · $/, ''),
      operator: mostCommon(g.rows.map((r) => r.firma)),
      lat: g.lat,
      lon: g.lon,
      powerKw: maxOf((dc.length ? dc : g.rows).map((r) => r.kw)),
      connectors,
      source: 'epdk' as const,
      updatedAt,
    };
  });
}

/** scripts/epdk_rows.py çıktısını (rows + date) okuyup out/stations.json yazar. */
async function main(): Promise<void> {
  const input = process.argv[2];
  if (!input) throw new Error('Kullanım: tsx src/epdk.ts <epdk_rows.json>');
  const { date, rows } = JSON.parse(await readFile(input, 'utf8')) as { date: string; rows: EpdkRow[] };
  const stations = parseEpdkRows(rows, date);
  await writeFile(new URL('../out/stations.json', import.meta.url), JSON.stringify(stations));
  const fast = stations.filter((s) => (s.powerKw ?? 0) >= 50 && s.connectors.includes('CCS2')).length;
  console.log(`${rows.length} soket → ${stations.length} istasyon (${fast} hızlı CCS2), tarih ${date}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fileURLToPath(new URL(`file:///${process.argv[1].replace(/\\/g, '/')}`))) {
  main().catch((error: unknown) => {
    console.error(`EPDK verisi işlenemedi. ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  });
}
