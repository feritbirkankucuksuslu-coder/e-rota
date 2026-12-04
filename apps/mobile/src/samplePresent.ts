import type { Stop } from '@e-rota/engine';
import { formatDuration, formatKm, formatSoc } from './format';

/** Örnek (deneme) planda gerçek değerlerin yerine gösterilen metin. */
export const SAMPLE_MASK = 'örnek veri';

export function summaryView(sample: boolean, r: { totalMinutes: number; stops: unknown[]; arrivalSoc: number }) {
  if (sample) return { total: SAMPLE_MASK, stops: SAMPLE_MASK, arrival: SAMPLE_MASK };
  return { total: formatDuration(r.totalMinutes), stops: String(r.stops.length), arrival: formatSoc(r.arrivalSoc) };
}

export function stopView(sample: boolean, stop: Stop): { name: string; detail: string; soc: string; backup: string | null } {
  if (sample) return { name: SAMPLE_MASK, detail: SAMPLE_MASK, soc: SAMPLE_MASK, backup: null };
  const kw = stop.station.powerKw;
  return {
    name: stop.station.name,
    detail: `${formatKm(stop.atKm)} · ${kw ? `${kw} kW` : 'güç bilinmiyor'}`,
    soc: `Varış ${formatSoc(stop.arriveSoc)} → çıkış ${formatSoc(stop.departSoc)} · şarj ~${formatDuration(stop.chargeMin)}`,
    backup: stop.backup?.name ?? null,
  };
}
