import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Station } from '@e-rota/engine';

export type StationFile = {
  attribution: string;
  license: 'ODbL-1.0' | 'EPDK-kamuya-acik';
  licenseUrl: string;
  fetchedAt: string;
  stations: Station[];
};

const ATTRIBUTION: Partial<Record<Station['source'], Pick<StationFile, 'attribution' | 'license' | 'licenseUrl'>>> = {
  osm: {
    attribution: '© OpenStreetMap contributors (ODbL)',
    license: 'ODbL-1.0',
    licenseUrl: 'https://opendatacommons.org/licenses/odbl/1-0/',
  },
  epdk: {
    attribution: 'Kaynak: EPDK Şarj@TR (kamuya açık veri)',
    license: 'EPDK-kamuya-acik',
    licenseUrl: 'https://apigateway.epdk.gov.tr/sarjIstasyonlari',
  },
};

export function makeStationFile(stations: Station[]): StationFile {
  if (stations.length === 0) throw new Error('İstasyon listesi boş, dosya üretilmedi');
  const sources = new Set(stations.map((s) => s.source));
  const meta = sources.size === 1 ? ATTRIBUTION[stations[0].source] : undefined;
  if (!meta) throw new Error(`Tek ve bilinen bir kaynak gerekli; bulunan: ${[...sources].join(', ')}`);
  const fetchedAt = stations.reduce((m, s) => (Date.parse(s.updatedAt) > Date.parse(m) ? s.updatedAt : m), stations[0].updatedAt);
  return {
    ...meta,
    fetchedAt,
    stations,
  };
}

async function main(): Promise<void> {
  const input = new URL('../out/stations.json', import.meta.url);
  const outDir = new URL('../../../apps/mobile/assets/data/', import.meta.url);
  const stations = JSON.parse(await readFile(input, 'utf8')) as Station[];
  const file = makeStationFile(stations);
  await mkdir(outDir, { recursive: true });
  const tmp = new URL('stations.json.tmp', outDir);
  await writeFile(tmp, JSON.stringify(file));
  await rename(tmp, new URL('stations.json', outDir));
  console.log(`${stations.length} istasyon yazıldı (fetchedAt ${file.fetchedAt}). Atıf: ${file.attribution}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fileURLToPath(new URL(`file:///${process.argv[1].replace(/\\/g, '/')}`))) {
  main().catch((error: unknown) => {
    console.error(`Paket üretilemedi. ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  });
}
