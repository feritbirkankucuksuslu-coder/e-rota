import type { PlanResult, Station, Stop } from '@e-rota/engine';
import type { JourneyOption, LatLon } from '@e-rota/route';

/** Cihazda saklanan son plan. Biçim değişirse `v` artırılır; eski kayıt yok sayılır. */
export type SavedPlan = {
  v: 1;
  savedAt: string;
  sample: boolean; // "örnek güzergâh (deneme)" ile mi üretildi
  fromName: string;
  toName: string;
  from: LatLon;
  to: LatLon;
  vehicleId: string;
  vehicleVerified: boolean;
  startSoc: number;
  minArrivalSoc: number;
  loadKg: number;
  tempC: number;
  cruiseKmh: number;
  distanceKm: number;
  line: LatLon[];
  options: JourneyOption[];
};

export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export const PLAN_KEY = 'e-rota/plan';

type Rec = Record<string, unknown>;
const isObj = (x: unknown): x is Rec => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const isLatLon = (x: unknown): x is LatLon => isObj(x) && isNum(x.lat) && isNum(x.lon);

function isStation(x: unknown): x is Station {
  return (
    isObj(x) &&
    isStr(x.id) &&
    isStr(x.name) &&
    (x.operator === null || isStr(x.operator)) &&
    isNum(x.lat) &&
    isNum(x.lon) &&
    (x.powerKw === null || isNum(x.powerKw)) &&
    Array.isArray(x.connectors) &&
    x.connectors.every(isStr) &&
    isStr(x.source) &&
    isStr(x.updatedAt)
  );
}

function isStop(x: unknown): x is Stop {
  return (
    isObj(x) &&
    isStation(x.station) &&
    isNum(x.atKm) &&
    isNum(x.arriveSoc) &&
    isNum(x.departSoc) &&
    isNum(x.chargeMin) &&
    (x.backup === null || isStation(x.backup)) &&
    (x.warning === null || x.warning === 'no_backup')
  );
}

function isResult(x: unknown): x is PlanResult {
  if (!isObj(x)) return false;
  if (x.ok === true) return Array.isArray(x.stops) && x.stops.every(isStop) && isNum(x.arrivalSoc) && isNum(x.totalMinutes);
  if (x.ok === false) return (x.reason === 'unreachable' || x.reason === 'invalid_input') && isStr(x.suggestion);
  return false;
}

const isOption = (x: unknown): x is JourneyOption =>
  isObj(x) && (x.key === 'fastest' || x.key === 'fewest') && isResult(x.result);

/** Kayıtlı planı okur. Boş, bozuk, eski sürüm ya da eksik alanlı kayıt → null (asla hata fırlatmaz). */
export function parseSavedPlan(raw: string | null): SavedPlan | null {
  if (raw === null) return null;
  let p: unknown;
  try {
    p = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObj(p) || p.v !== 1) return null;
  const valid =
    isStr(p.savedAt) &&
    typeof p.sample === 'boolean' &&
    isStr(p.fromName) &&
    isStr(p.toName) &&
    isLatLon(p.from) &&
    isLatLon(p.to) &&
    isStr(p.vehicleId) &&
    typeof p.vehicleVerified === 'boolean' &&
    [p.startSoc, p.minArrivalSoc, p.loadKg, p.tempC, p.cruiseKmh, p.distanceKm].every(isNum) &&
    Array.isArray(p.line) &&
    p.line.length >= 2 &&
    p.line.every(isLatLon) &&
    Array.isArray(p.options) &&
    p.options.length > 0 &&
    p.options.every(isOption);
  return valid ? (p as SavedPlan) : null;
}

export async function loadPlan(store: KeyValueStore): Promise<SavedPlan | null> {
  try {
    return parseSavedPlan(await store.getItem(PLAN_KEY));
  } catch {
    return null;
  }
}

/** Kaydetme hatası planı bozmaz; yalnız false döner. */
export async function savePlan(store: KeyValueStore, plan: SavedPlan): Promise<boolean> {
  try {
    await store.setItem(PLAN_KEY, JSON.stringify(plan));
    return true;
  } catch {
    return false;
  }
}
