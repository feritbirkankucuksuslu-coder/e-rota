import { describe, it, expect } from 'vitest';
import { SAMPLE_MASK, stopView, summaryView } from '../src/samplePresent.js';

const station = { id: 's1', name: 'Gerçek İstasyon', lat: 0, lon: 0, powerKw: 120 } as never;
const backup = { id: 's2', name: 'Yedek İstasyon', lat: 0, lon: 0 } as never;
const stop = { station, backup, atKm: 123.4, arriveSoc: 12.7, departSoc: 80.2, chargeMin: 24.2 } as never;
const result = { totalMinutes: 250, stops: [stop, stop], arrivalSoc: 33.9 };

describe('örnek plan sunumu', () => {
  it('örnek planda gerçek istasyon adı, mola sayısı, süre ve SoC gösterilmez', () => {
    const sv = summaryView(true, result);
    expect(sv).toEqual({ total: SAMPLE_MASK, stops: SAMPLE_MASK, arrival: SAMPLE_MASK });
    const v = stopView(true, stop);
    expect(v).toEqual({ name: SAMPLE_MASK, detail: SAMPLE_MASK, soc: SAMPLE_MASK, backup: null });
    expect(JSON.stringify(v)).not.toContain('Gerçek');
  });
  it('gerçek planda biçimlenmiş değerler döner', () => {
    const sv = summaryView(false, result);
    expect(sv.stops).toBe('2');
    expect(sv.arrival).toBe('%33');
    const v = stopView(false, stop);
    expect(v.name).toBe('Gerçek İstasyon');
    expect(v.detail).toContain('120 kW');
    expect(v.soc).toContain('%12');
    expect(v.backup).toBe('Yedek İstasyon');
  });
});
