import { mkdir, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { coverage } from './coverage.js';
import { parseOverpass } from './osm.js';

const API = 'https://overpass-api.de/api/interpreter';
const QUERY = `[out:json][timeout:180];
area["ISO3166-1"="TR"]->.tr;
nwr["amenity"="charging_station"](area.tr);
out center;`;

const outDir = new URL('../out/', import.meta.url);
const outFile = new URL('stations.json', outDir);

async function main(): Promise<void> {
  // Tek istek, yeniden deneme yok: genel Overpass sunucusu ortak kullanımdadır.
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'User-Agent': 'e-rota-data' },
    body: new URLSearchParams({ data: QUERY }),
    signal: AbortSignal.timeout(240_000),
  });
  if (!res.ok) throw new Error(`Overpass isteği başarısız: HTTP ${res.status} ${res.statusText}`);

  const json = (await res.json()) as { elements?: unknown[]; osm3s?: { timestamp_osm_base?: string } };
  const fetchedAt = new Date().toISOString();
  const stations = parseOverpass(json, fetchedAt);
  if (stations.length === 0) throw new Error('Overpass boş sonuç döndürdü');

  await mkdir(outDir, { recursive: true });
  const tmp = new URL('stations.json.tmp', outDir);
  await writeFile(tmp, JSON.stringify(stations, null, 2));
  await rename(tmp, outFile);

  const c = coverage(stations);
  const pct = (n: number) => `%${((100 * n) / c.total).toFixed(1).replace('.', ',')}`;
  console.log(`Çekilme zamanı: ${fetchedAt}`);
  console.log(`OSM veri tarihi: ${json.osm3s?.timestamp_osm_base ?? 'bilinmiyor'}`);
  console.log(`Overpass öğe sayısı: ${json.elements!.length}`);
  console.log(`Koordinatsız veya uygunsuz olduğu için atlanan: ${json.elements!.length - stations.length}`);
  console.log(`Toplam istasyon (konumlu): ${c.total}`);
  console.log(`Soket bilgisi olan: ${c.withConnector} (${pct(c.withConnector)})`);
  console.log(`Güç bilgisi olan: ${c.withPower} (${pct(c.withPower)})`);
  console.log(`Kullanılabilir DC (CCS2 ve en az 50 kW): ${c.usableDc} (${pct(c.usableDc)})`);
  console.log(`Dosya: ${fileURLToPath(outFile)}`);
  console.log('Atıf: © OpenStreetMap contributors (ODbL)');
}

main().catch((error: unknown) => {
  console.error(`Veri güncellenemedi, eski dosyaya dokunulmadı. ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
