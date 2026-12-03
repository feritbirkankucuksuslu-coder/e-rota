import data from '../data/vehicles.json' with { type: 'json' };
import type { Connector, Vehicle } from './types.js';

const CONNECTORS: readonly Connector[] = ['CCS2', 'Type2', 'CHAdeMO'];

const isText = (x: unknown): boolean => typeof x === 'string' && x.trim() !== '';
const isPositive = (x: unknown): boolean => typeof x === 'number' && Number.isFinite(x) && x > 0;

export function isChargeCurve(x: unknown): boolean {
  if (!Array.isArray(x) || x.length === 0) return false;
  let previousSoc = -1;
  return x.every((point: unknown) => {
    if (!Array.isArray(point) || point.length !== 2) return false;
    const [soc, kw] = point as unknown[];
    if (typeof soc !== 'number' || !(soc > previousSoc && soc >= 0 && soc <= 100)) return false;
    previousSoc = soc;
    return isPositive(kw);
  });
}

/** Aracı denetler; geçersizse hatalı alanın adını içeren bir hata fırlatır. */
export function validateVehicle(x: unknown): Vehicle {
  if (typeof x !== 'object' || x === null) throw new Error('Araç bir nesne olmalı');
  const v = x as Record<string, unknown>;
  const check = (field: keyof Vehicle, ok: boolean, rule: string): void => {
    if (!ok) throw new Error(`Geçersiz araç alanı ${field}: ${rule}`);
  };

  for (const field of ['id', 'name', 'source'] as const) {
    check(field, isText(v[field]), 'boş olmayan metin olmalı');
  }
  for (const field of ['usableKwh', 'whPerKm90', 'massKg', 'maxDcKw'] as const) {
    check(field, isPositive(v[field]), 'sıfırdan büyük sayı olmalı');
  }
  const connectors = v.connectors;
  check(
    'connectors',
    Array.isArray(connectors) &&
      connectors.length > 0 &&
      connectors.every((c) => CONNECTORS.includes(c as Connector)),
    `en az bir tane, ${CONNECTORS.join(', ')} içinden olmalı`,
  );
  check(
    'chargeCurve',
    isChargeCurve(v.chargeCurve),
    'boş olmamalı; [soc, kw] çiftlerinde soc 0-100 arasında artan, kw sıfırdan büyük olmalı',
  );
  check('verified', typeof v.verified === 'boolean', 'true ya da false olmalı');

  return x as Vehicle;
}

/** Pakete gömülü araç kataloğu (dosya sistemi kullanmaz). */
export function loadVehicles(): Vehicle[] {
  return data.map(validateVehicle);
}
