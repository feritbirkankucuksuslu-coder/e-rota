import type { Vehicle } from './types.js';

/** Eğri noktaları arasında doğrusal; eğrinin dışında en yakın uç değer. */
function curveKw(curve: Vehicle['chargeCurve'], soc: number): number {
  let [prevSoc, prevKw] = curve[0];
  if (soc <= prevSoc) return prevKw;
  for (const [nextSoc, nextKw] of curve) {
    if (soc <= nextSoc) {
      return prevKw + ((nextKw - prevKw) * (soc - prevSoc)) / (nextSoc - prevSoc);
    }
    [prevSoc, prevKw] = [nextSoc, nextKw];
  }
  return prevKw;
}

/** %1'lik adımlarla toplar; her adımın gücü adımın orta noktasında alınır. */
export function chargeMinutes(v: Vehicle, stationKw: number, fromSoc: number, toSoc: number): number {
  let minutes = 0;
  for (let soc = fromSoc; soc < toSoc; soc += 1) {
    const step = Math.min(1, toSoc - soc);
    const kw = Math.min(stationKw, v.maxDcKw, curveKw(v.chargeCurve, soc + step / 2));
    minutes += (((v.usableKwh * step) / 100) / kw) * 60;
  }
  return minutes;
}
