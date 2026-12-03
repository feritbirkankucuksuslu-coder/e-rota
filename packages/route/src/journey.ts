import { type PlanResult, type Station, type Vehicle, planTrip } from '@e-rota/engine';
import { matchStations } from './corridor.js';
import { thinStations } from './thin.js';
import type { Elevation } from './elevation.js';
import { JourneyError } from './errors.js';
import { type LatLon, cumulativeKm } from './geo.js';
import type { RouteResult, Router } from './router.js';
import { buildSegments } from './segments.js';

export { JourneyError } from './errors.js';

export type JourneyRequest = {
  from: LatLon;
  to: LatLon;
  vehicle: Vehicle;
  stations: Station[];
  startSoc: number;
  minArrivalSoc: number;
  loadKg: number;
  tempC: number;
  cruiseKmh: number;
};
export type JourneyOption = { key: 'fastest' | 'fewest'; result: PlanResult };

const STEP_KM = 0.5;

/** Çizgiyi her 0,5 km'de bir örnekler; son nokta her zaman dahildir. */
function sampleLine(line: LatLon[]): { km: number; point: LatLon }[] {
  const cum = cumulativeKm(line);
  const total = cum[cum.length - 1];
  const out: { km: number; point: LatLon }[] = [];
  let i = 1;
  const at = (km: number): LatLon => {
    while (i < line.length - 1 && cum[i] < km) i++;
    const span = cum[i] - cum[i - 1];
    const t = span === 0 ? 0 : Math.min(1, Math.max(0, (km - cum[i - 1]) / span));
    return { lat: line[i - 1].lat + (line[i].lat - line[i - 1].lat) * t, lon: line[i - 1].lon + (line[i].lon - line[i - 1].lon) * t };
  };
  for (let km = 0; km < total; km += STEP_KM) out.push({ km, point: at(km) });
  out.push({ km: total, point: line[line.length - 1] });
  return out;
}

export async function planJourney(
  req: JourneyRequest,
  deps: { router: Router; elevation: Elevation },
): Promise<{ route: RouteResult; options: JourneyOption[] }> {
  const route = await deps.router.route(req.from, req.to);
  if (route.line.length < 2) throw new JourneyError('Rota hizmetinden geçersiz yanıt geldi.');
  const samples = sampleLine(route.line);

  let elev: number[];
  try {
    elev = await deps.elevation.sample(samples.map((s) => s.point));
  } catch (e) {
    if (e instanceof JourneyError) throw e;
    throw new JourneyError('Yükseklik verisi alınamadı. Rota planlanamıyor.');
  }
  if (!Array.isArray(elev) || elev.length !== samples.length || elev.some((v) => typeof v !== 'number' || !Number.isFinite(v))) {
    throw new JourneyError('Yükseklik verisi eksik geldi. Rota planlanamıyor.');
  }

  const matched = thinStations(matchStations(route.line, req.stations), req.vehicle);
  const segments = buildSegments({
    samples: samples.map((s, i) => ({ km: s.km, elevM: elev[i] })),
    speeds: route.speeds,
    breakKm: matched.map((m) => m.atKm),
    tempC: req.tempC,
    cruiseKmh: req.cruiseKmh,
  });

  const options = (['fastest', 'fewest'] as const).map((key) => ({
    key,
    result: planTrip({
      vehicle: req.vehicle,
      segments,
      stations: matched,
      startSoc: req.startSoc,
      minArrivalSoc: req.minArrivalSoc,
      loadKg: req.loadKg,
      preference: key,
    }),
  }));
  return { route, options };
}
