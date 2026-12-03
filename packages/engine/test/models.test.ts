import { describe, expect, it } from 'vitest';
import { loadTrModels, loadVehicles, validateTrModel, type TrModel } from '../src/index.js';

const valid: TrModel = { brand: 'Test', model: 'Model', segment: 'binek', status: 'veri_bekliyor' };

describe('validateTrModel', () => {
  it('geçerli kaydı aynen döndürür', () => {
    expect(validateTrModel(valid)).toEqual(valid);
  });

  it.each([
    ['brand', ''],
    ['brand', 5],
    ['model', '  '],
    ['model', undefined],
    ['segment', 'suv'],
    ['segment', undefined],
    ['status', 'hazir'],
    ['status', undefined],
    ['vehicleId', 'x'],
    ['note', ''],
    ['note', 5],
  ])('geçersiz %s alanını adıyla reddeder: %j', (field, value) => {
    expect(() => validateTrModel({ ...valid, [field]: value })).toThrow(new RegExp(`alanı ${field}:`));
  });

  it('katalogda kaydında vehicleId zorunludur', () => {
    expect(() => validateTrModel({ ...valid, status: 'katalogda' })).toThrow(/alanı vehicleId:/);
    expect(() => validateTrModel({ ...valid, status: 'katalogda', vehicleId: '' })).toThrow(/alanı vehicleId:/);
  });

  it('kapsam_disi kaydında note zorunludur', () => {
    expect(() => validateTrModel({ ...valid, status: 'kapsam_disi' })).toThrow(/alanı note:/);
  });

  it('nesne olmayan girdiyi reddeder', () => {
    expect(() => validateTrModel(null)).toThrow(/Model kaydı/);
  });
});

describe('loadTrModels', () => {
  const all = loadTrModels();
  const vehicles = loadVehicles();
  const inCatalog = all.filter((m) => m.status === 'katalogda');

  it('her kayıt doğrulamadan geçer', () => {
    expect(all.length).toBeGreaterThan(0);
    for (const m of all) expect(validateTrModel(m)).toEqual(m);
  });

  it('kullanıcı listesinin sayıları korunur', () => {
    const count = (key: 'segment' | 'status', value: string) => all.filter((m) => m[key] === value).length;
    expect(all).toHaveLength(148);
    expect(['binek', 'ticari', 'mikro'].map((s) => count('segment', s))).toEqual([125, 18, 5]);
    expect(['katalogda', 'veri_bekliyor', 'kapsam_disi'].map((s) => count('status', s))).toEqual([5, 138, 5]);
  });

  it('katalogda ancak ve ancak katalogda bulunan bir vehicleId varsa', () => {
    const ids = new Set(vehicles.map((v) => v.id));
    for (const m of all) {
      expect(m.vehicleId !== undefined).toBe(m.status === 'katalogda');
      if (m.vehicleId !== undefined) expect(ids.has(m.vehicleId)).toBe(true);
    }
  });

  it('her katalog aracı tam bir kayıtla eşleşir', () => {
    for (const v of vehicles) {
      expect(all.filter((m) => m.vehicleId === v.id)).toHaveLength(1);
    }
    expect(inCatalog).toHaveLength(vehicles.length);
  });

  it('katalogdaki kayıtların notu tek kapsanan varyantı adıyla söyler', () => {
    for (const m of inCatalog) {
      const vehicle = vehicles.find((v) => v.id === m.vehicleId)!;
      expect(m.note).toContain(vehicle.name);
      expect(m.note).toMatch(/diğer varyantlar kapsanmıyor/);
    }
    expect(inCatalog.map((m) => `${m.brand} ${m.model}`).sort()).toEqual([
      'Hyundai KONA Elektrik',
      'MG MG4 Electric',
      'Renault Megane E-Tech',
      'Tesla Model Y',
      'Togg T10X',
    ]);
  });

  it('kapsam_disi kayıtlarda note var', () => {
    for (const m of all.filter((x) => x.status === 'kapsam_disi')) {
      expect(m.note?.trim()).toBeTruthy();
    }
  });

  it('mikro kayıtlar kapsam_disi', () => {
    const micro = all.filter((m) => m.segment === 'mikro');
    expect(micro.map((m) => m.model).sort()).toEqual(['Ami', 'Aura', 'EV1', 'Fit', 'Topolino']);
    expect(micro.every((m) => m.status === 'kapsam_disi')).toBe(true);
  });

  it('(brand, model) çifti tekil', () => {
    expect(new Set(all.map((m) => JSON.stringify([m.brand, m.model]))).size).toBe(all.length);
  });

  it('Togg T10X ve T10F var', () => {
    const togg = all.filter((m) => m.brand === 'Togg').map((m) => m.model);
    expect(togg).toEqual(['T10X', 'T10F']);
  });

  it('ayrı model adları ayrı kayıt, gövde türevleri tek kayıt', () => {
    const models = all.map((m) => m.model);
    for (const name of ['Model S', 'Model X', 'EQE', 'EQE SUV', 'i5', 'i5 Touring', 'ID.3', 'ID.5']) {
      expect(models).toContain(name);
    }
    for (const derived of ['Q4 Sportback e-tron', 'Enyaq Coupé', 'Topolino Plus', 'IONIQ 5 N', 'Mokka GSE']) {
      expect(models).not.toContain(derived);
      expect(all.some((m) => m.note?.includes(derived))).toBe(true);
    }
  });
});
