import { describe, expect, it } from 'vitest';
import { loadTrModels, loadVehicles, validateTrModel, type TrModel } from '../src/index.js';

const valid: TrModel = { brand: 'Test', model: 'Model', segment: 'binek', status: 'veri_bekliyor' };

/** Kullanıcının listesinden beklenen kayıtlar (marka: modeller, '|' ile ayrılmış). */
const EXPECTED: Record<string, string> = {
  'Alfa Romeo': 'Junior Elettrica',
  Alpine: 'A290',
  Arora: 'S1|S2',
  Audi: 'A6 e-tron|S6 e-tron|e-tron GT|Q4 e-tron|Q6 e-tron|Q8 e-tron',
  BMW: 'i3|i4|i5|i7|iX1|iX2|iX3|iX',
  BYD: 'Atto 2|Atto 3|Dolphin|Han|Seal|Seal U EV|Sealion 7|Tang',
  CENNTRO: 'Logistar 100|Logistar 200|Logistar 260',
  Chery: 'eQ1|Omoda E5',
  'Citroën': 'Ami|ë-C3|ë-C3 Aircross|ë-C4|ë-C4 X|ë-C5 Aircross|ë-Berlingo|ë-Jumpy|ë-Jumper',
  Cupra: 'Born|Tavascan',
  Dacia: 'Spring',
  DFSK: 'EC31|EC35',
  Fiat: '500e|600e|Grande Panda Elektrik|Topolino|E-Doblo|E-Scudo|E-Ducato',
  Ford: 'Capri Elektrik|Explorer Elektrik|Mustang Mach-E|Puma Gen-E|E-Transit|E-Transit Custom|E-Transit Courier|E-Tourneo Courier|E-Tourneo Custom',
  Hongqi: 'E-HS9',
  Hyundai: 'INSTER|IONIQ 3|IONIQ 5|IONIQ 6|IONIQ 9|KONA Elektrik',
  Jaguar: 'I-Pace',
  Jeep: 'Avenger Elektrik',
  Jiayuan: 'City Spirit',
  Karsan: 'e-ATAK|e-JEST',
  'KG Mobility (KGM / SsangYong)': 'Musso EV|Torres EVX',
  Kia: 'EV2|EV3|EV4|EV5|EV6|EV9|Niro EV',
  Kral: 'Bello',
  Leapmotor: 'C10|T03',
  Lexus: 'RZ|UX 300e',
  Lotus: 'Eletre|Emeya',
  Maserati: 'GranTurismo Folgore|Grecale Folgore',
  Maxus: 'Euniq 5|Euniq 6|Mifa 9|eDeliver 3|eDeliver 9',
  'Mercedes-Benz': 'C-Serisi (Elektrikli)|CLA (Elektrikli)|EQA|EQB|EQC|EQE|EQE SUV|EQS|EQS SUV|G 580 EQ Technology|GLB (Elektrikli)|GLC (Elektrikli)|EQT|EQV|eVito|eSprinter',
  MG: 'Cyberster|Marvel R|MG4 Electric|ZS EV',
  Microlino: 'Microlino',
  MINI: 'Aceman|Cooper Electric|Countryman E',
  Neta: 'GT|U',
  Nissan: 'Ariya|Leaf|Townstar EV',
  Opel: 'Astra Elektrik|Corsa Elektrik|Frontera Elektrik|Grandland Elektrik|Mokka Elektrik|Combo Elektrik|Zafira Elektrik|Vivaro Elektrik',
  Peugeot: 'e-208|e-2008|e-308|e-408|e-3008|e-5008|e-Rifter|e-Partner|e-Expert|e-Boxer',
  Polestar: 'Polestar 2|Polestar 3|Polestar 4',
  Porsche: 'Macan Electric|Taycan',
  Reeder: 'ReeV Aura|ReeV Fancy',
  Renault: '4 E-Tech|5 E-Tech|Megane E-Tech|Scenic E-Tech|Twizy|Zoe|Kangoo E-Tech|Master E-Tech',
  RKS: 'A1|M5|R3',
  'Rolls-Royce': 'Spectre',
  Seres: 'Seres 3',
  Silence: 'S04',
  'Škoda': 'Elroq|Enyaq',
  Skywell: 'ET5',
  Smart: '#1|#3|Fortwo EQ',
  Subaru: 'Solterra',
  Tesla: 'Model 3|Model S|Model X|Model Y',
  Togg: 'T10F|T10X',
  Toyota: 'bZ4X|Proace City Electric',
  Volkswagen: 'ID.3|ID.4|ID.5|ID.7|ID. Buzz',
  Volta: 'EV1|EV2',
  Volvo: 'EC40|ES90|EX30|EX40|EX60|EX90',
  Voyah: 'Free',
  XEV: 'Yoyo',
  Xiaomi: 'SU7',
  Yuki: 'Amy|Tria',
  Zeekr: 'Zeekr 001|Zeekr X',
};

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

  it('kullanıcı listesindeki kayıtların tamamı ve yalnız onlar var', () => {
    const actual = all.map((m) => `${m.brand}: ${m.model}`).sort();
    const expected = Object.entries(EXPECTED).flatMap(([brand, list]) => list.split('|').map((m) => `${brand}: ${m}`));
    expect(actual).toEqual(expected.sort());
  });

  it('segment ve durum sayıları', () => {
    const count = (key: 'segment' | 'status', value: string) => all.filter((m) => m[key] === value).length;
    expect(all).toHaveLength(199);
    expect(['binek', 'ticari', 'mikro'].map((s) => count('segment', s))).toEqual([154, 26, 19]);
    expect(['katalogda', 'veri_bekliyor', 'kapsam_disi'].map((s) => count('status', s))).toEqual([5, 175, 19]);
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

  const find = (brand: string, model: string): TrModel => {
    const found = all.find((m) => m.brand === brand && m.model === model);
    if (!found) throw new Error(`Kayıt yok: ${brand} ${model}`);
    return found;
  };

  it('mikro kayıtlar listede mikro mobilite olanlardır ve kapsam_disi', () => {
    const micro = all.filter((m) => m.segment === 'mikro');
    expect(micro.map((m) => m.model).sort()).toEqual(
      ['S1', 'S2', 'Ami', 'Topolino', 'City Spirit', 'Bello', 'Microlino', 'ReeV Aura', 'ReeV Fancy', 'Twizy', 'A1', 'M5', 'R3', 'S04', 'EV1', 'EV2', 'Yoyo', 'Amy', 'Tria'].sort(),
    );
    for (const m of micro) {
      expect(m.status).toBe('kapsam_disi');
      expect(m.note).toMatch(/Şehirlerarası rota ve DC şarj planlamasının konusu değil; teknik özellik doğrulanmadı/);
    }
  });

  it('(brand, model) çifti tekil', () => {
    expect(new Set(all.map((m) => JSON.stringify([m.brand, m.model]))).size).toBe(all.length);
  });

  it('Togg T10X ve T10F var', () => {
    const togg = all.filter((m) => m.brand === 'Togg').map((m) => m.model);
    expect(togg.sort()).toEqual(['T10F', 'T10X']);
  });

  it.each([
    ['Audi', 'A6 e-tron', 'A6 Avant e-tron'],
    ['Audi', 'e-tron GT', 'RS e-tron GT'],
    ['Audi', 'Q4 e-tron', 'Q4 Sportback e-tron'],
    ['Audi', 'Q6 e-tron', 'SQ6 e-tron'],
    ['Audi', 'Q8 e-tron', 'SQ8 e-tron'],
    ['Audi', 'Q8 e-tron', 'e-tron S'],
    ['BMW', 'i5', 'i5 Touring'],
    ['BMW', 'i5', 'eDrive40 / xDrive40 / M60'],
    ['Citroën', 'Ami', 'Dark Side / Sunrise / Sunset'],
    ['Fiat', 'Topolino', 'Topolino Plus'],
    ['Hyundai', 'INSTER', 'INSTER Cross'],
    ['Hyundai', 'IONIQ 5', 'IONIQ 5 N'],
    ['Mercedes-Benz', 'EQE', 'EQE 280 / 350 / 43 AMG / 53 AMG'],
    ['Mercedes-Benz', 'EQS SUV', 'EQS 450 / 500 / 580 / 53 AMG'],
    ['MINI', 'Countryman E', 'SE ALL4'],
    ['Opel', 'Mokka Elektrik', 'Mokka GSE'],
    ['Peugeot', 'e-2008', 'e-2008 GT'],
    ['Porsche', 'Macan Electric', 'Macan 4 / Macan Turbo'],
    ['Porsche', 'Taycan', 'Taycan Cross Turismo'],
    ['Porsche', 'Taycan', 'GTS / Turbo / Turbo S / Turbo GT'],
    ['Seres', 'Seres 3', 'DFSK'],
    ['Škoda', 'Enyaq', 'Enyaq Coupé'],
    ['Tesla', 'Model S', 'özel ithalat'],
    ['Tesla', 'Model X', 'özel ithalat'],
    ['Karsan', 'e-ATAK', 'Otobüs'],
    ['Karsan', 'e-JEST', 'Minibüs'],
    ['Renault', 'Twizy', 'İkinci el'],
    ['Chery', 'eQ1', 'Sınırlı/dönemsel'],
    ['Smart', '#3', 'Özel ithalat ve ikinci el'],
    ['Zeekr', 'Zeekr X', 'Özel ithalat'],
  ])('%s %s notu "%s" bilgisini taşır', (brand, model, text) => {
    expect(find(brand, model).note).toContain(text);
  });

  it('ticari/binek kayıtlar binek ve notta belirtilir', () => {
    const mixed = all.filter((m) => m.note?.includes('Ticari/binek'));
    expect(mixed.map((m) => m.model).sort()).toEqual(
      ['E-Transit', 'E-Transit Custom', 'E-Transit Courier', 'E-Tourneo Courier', 'E-Tourneo Custom', 'EQT', 'EQV', 'eVito', 'eSprinter', 'ID. Buzz'].sort(),
    );
    expect(mixed.every((m) => m.segment === 'binek')).toBe(true);
  });
});
