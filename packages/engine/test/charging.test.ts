import { describe, expect, it } from 'vitest';
import { chargeMinutes } from '../src/charging.js';
import type { Vehicle } from '../src/types.js';
import { testVehicle } from './fixtures.js';

const taper: Vehicle = {
  ...testVehicle,
  chargeCurve: [
    [0, 100],
    [50, 100],
    [100, 20],
  ],
};

describe('chargeMinutes', () => {
  it('istasyon gücüyle sınırlanır', () => {
    expect(chargeMinutes(testVehicle, 50, 20, 80)).toBeCloseTo(57.6, 1);
  });

  it('aracın azami DC gücüyle sınırlanır', () => {
    expect(chargeMinutes(testVehicle, 300, 20, 80)).toBeCloseTo(28.8, 1);
    expect(chargeMinutes({ ...testVehicle, maxDcKw: 50 }, 300, 20, 80)).toBeCloseTo(57.6, 1);
  });

  it('hedef başlangıçtan düşükse sıfır döner', () => {
    expect(chargeMinutes(testVehicle, 50, 80, 20)).toBe(0);
  });

  it('eğri düştükçe aynı miktar daha uzun sürer', () => {
    expect(chargeMinutes(taper, 100, 70, 90)).toBeGreaterThan(chargeMinutes(taper, 100, 20, 40));
  });

  it('eğri noktaları arasında gücü doğrusal hesaplar', () => {
    // %75-76 adımının ortası %75,5: güç 100 - 80 * 25,5 / 50 = 59,2 kW
    expect(chargeMinutes(taper, 100, 75, 76)).toBeCloseTo((0.8 / 59.2) * 60, 6);
  });

  it('kesirli aralıkta yalnızca istenen miktarı sayar', () => {
    expect(chargeMinutes(testVehicle, 100, 20.25, 21.75)).toBeCloseTo(0.72, 6);
  });
});
