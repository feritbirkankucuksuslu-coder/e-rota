import { describe, it, expect } from 'vitest';
import { haversineKm, cumulativeKm, pointAtKm, decodePolyline } from '../src/geo.js';

describe('geo', () => {
  it('bir enlem derecesi yaklaşık 111,2 km', () => {
    expect(haversineKm({ lat: 40, lon: 30 }, { lat: 41, lon: 30 })).toBeCloseTo(111.2, 0);
  });
  it('kümülatif mesafe ve noktaAtKm', () => {
    const line = [{ lat: 40, lon: 30 }, { lat: 41, lon: 30 }, { lat: 42, lon: 30 }];
    const c = cumulativeKm(line);
    expect(c[0]).toBe(0);
    expect(c[2]).toBeCloseTo(222.4, 0);
    const p = pointAtKm(line, c[1] / 2);
    expect(p.lat).toBeCloseTo(40.5, 2);
    expect(pointAtKm(line, -5)).toEqual(line[0]);
    expect(pointAtKm(line, 9999)).toEqual(line[2]);
  });
  it('bilinen polyline çözümü (precision 5 ve 6)', () => {
    const pts = decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@', 5);
    expect(pts).toHaveLength(3);
    expect(pts[0].lat).toBeCloseTo(38.5, 5);
    expect(pts[0].lon).toBeCloseTo(-120.2, 5);
    expect(pts[2].lat).toBeCloseTo(43.252, 5);
    expect(pts[2].lon).toBeCloseTo(-126.453, 5);
    const p6 = decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@');
    expect(p6[0].lat).toBeCloseTo(3.85, 5);
  });
});
