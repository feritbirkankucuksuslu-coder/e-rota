# e-rota Plan 1: Veri Doğrulama ve Hesap Motoru

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** İstasyon verisinin kullanılabilirliğini ölçmek ve verilen rota için şarj duraklarını hesaplayan, test edilmiş bir TypeScript motoru üretmek.

**Architecture:** Ağ erişimi olmayan saf fonksiyonlardan oluşan `packages/engine` (sonraki planda telefonda çalışacak) ve açık veriyi çekip dosyaya yazan `packages/data`. İki parça yalnız `Station` tipiyle bağlanır.

**Tech Stack:** TypeScript (strict, ESM), Node 26, npm workspaces, Vitest, tsx. Ücretli servis yok.

**Spec:** `docs/superpowers/specs/2026-12-03-e-rota-design.md`

**Plan dizisi:** 1) veri + motor (bu plan; spec aşama 0-1) · 2) mobil ekranlar, harita, rota (aşama 2) · 3) üyelik, yorum, rapor (aşama 3) · 4) Gemini, reklam, izinler, beta, yayın (aşama 4-5).

**Bu planda olmayanlar:** ücret tahmini ve "En ucuz" (fiyat verisi doğrulanınca); Open Charge Map ve EPDK içe aktarımı (Task 5 şart sonucuna göre); zamanlanmış veri güncelleme (Plan 2). Araç "doğrulandı" eşiği (plan kararı, Plan 4'te uygulanır): en az 3 farklı rotadan en az 10 kayıt.

## Global Constraints

- Tüm yollar `C:\Users\wessl\Desktop\BambooMM\e-rota` köküne göredir; bu klasör kendi git deposudur. Üstteki BambooMM dosyalarına dokunulmaz.
- Para harcanmaz; ücretli veya kart isteyen servis kullanılmaz.
- Güvenlik payı: durağa varışta `verified: false` araçta en az %20, `verified: true` araçta %15. Son varış alt sınırı %10.
- Yedek: asıl durağa güvenlik payıyla varıldığında yedeğe en az %5 ile ulaşılır; yoksa durak `no_backup` uyarısı taşır.
- Rota boyunca hiçbir noktada şarj %5'in altına inmez (plan kararı).
- Uygun plan yoksa plan uydurulmaz; neden ve öneri döner.
- Yapay zekâ hiçbir sayıyı hesaplamaz.
- Araç verisi açık kaynaktan alınır, kaynak adresi tutulur, ilk sürümde hepsi `verified: false`.
- Motor katsayıları doğrulanmamış başlangıç değerleridir; tek dosyada (`constants.ts`) durur.
- İstasyon verisi atıfla kullanılır: "© OpenStreetMap contributors (ODbL)".
- "En ucuz" seçeneği fiyat verisi doğrulanana kadar yoktur.
- Kullanıcıya görünen metinler Türkçedir.

## Review Focus

1. Rota ortasında tepe: varış şarjı yeterli ama zirvede %5'in altı → plan reddedilir (Task 4).
2. Gücü veya soketi bilinmeyen istasyon → plana alınmaz (Task 4, Task 5).
3. Dolu bataryayla uzun iniş → şarj %100'ü aşmaz (Task 2).
4. Hiçbir istasyona yetmeyen başlangıç şarjı → uydurma plan yok, öneri var (Task 4).
5. Geçersiz girdi (şarj 0-100 dışı, boş rota, NaN) → `invalid_input` (Task 4).

## Dosya yapısı

```
package.json, tsconfig.base.json, .gitignore
packages/engine/src/  types.ts  constants.ts  energy.ts  charging.ts  planner.ts  vehicles.ts  index.ts
packages/engine/data/vehicles.json
packages/engine/test/ energy.test.ts  charging.test.ts  planner.test.ts  vehicles.test.ts  fixtures.ts
packages/data/src/    osm.ts  coverage.ts  fetch.ts
packages/data/test/   osm.test.ts
docs/veri-dogrulama.md
```

---

### Task 1: Proje iskeleti ve ortak tipler

**Files:** Create: kök yapılandırma dosyaları, `packages/engine/src/{types,constants,index}.ts`, `packages/engine/test/fixtures.ts`, iki paketin `package.json` dosyası.

**Interfaces — Produces (`types.ts`):**

```ts
export type Connector = 'CCS2' | 'Type2' | 'CHAdeMO';
export interface Vehicle {
  id: string; name: string; usableKwh: number; whPerKm90: number; massKg: number;
  maxDcKw: number; connectors: Connector[];
  chargeCurve: [soc: number, kw: number][];   // soc artan, 0..100
  source: string; verified: boolean;
}
export interface Segment { distanceKm: number; speedKmh: number; climbM: number; descentM: number; tempC: number }
export interface Station {
  id: string; name: string; operator: string | null; lat: number; lon: number;
  powerKw: number | null; connectors: Connector[];
  source: 'osm' | 'epdk' | 'ocm'; updatedAt: string;
}
export interface RouteStation { station: Station; atKm: number; detourKm: number }  // detourKm tek yön
```

`constants.ts`: `AERO_SHARE=0.55`, `REF_SPEED_KMH=90`, `COLD_BELOW_C=20`, `COLD_PER_C=0.01`, `HOT_ABOVE_C=25`, `HOT_PER_C=0.008`, `CLIMB_EFFICIENCY=0.9`, `REGEN_EFFICIENCY=0.6`, `RESERVE_UNVERIFIED=20`, `RESERVE_VERIFIED=15`, `MIN_FINAL_SOC=10`, `ROUTE_FLOOR_SOC=5`, `STOP_OVERHEAD_MIN=5`, `DETOUR_SPEED_KMH=50`, `SOC_STEP=5`.

`fixtures.ts`: `testVehicle` (usableKwh 80, whPerKm90 180, massKg 2000, maxDcKw 100, `['CCS2']`, curve `[[0,100],[100,100]]`, verified false); `flat(km, over?)` → tek segment (90 km/s, 20 °C, tırmanış/iniş 0); `station(id, atKm, over?)` → CCS2, 100 kW, detourKm 0.

- [ ] **Step 1:** `git init` (e-rota içinde); `.gitignore`: `node_modules`, `dist`, `packages/data/out`.
- [ ] **Step 2:** npm workspaces, strict tsconfig, kökte `npm test` → `vitest run`, `npm run typecheck` → `tsc --noEmit`; dev bağımlılıkları `typescript vitest tsx @types/node`.
- [ ] **Step 3:** Yukarıdaki tipleri, sabitleri ve fixture'ları yaz.
- [ ] **Step 4:** `npm install` ve `npm run typecheck` → hatasız.
- [ ] **Step 5:** Commit: `chore: proje iskeleti ve ortak tipler`

### Task 2: Tüketim hesabı

**Files:** Create: `packages/engine/src/energy.ts`; Test: `packages/engine/test/energy.test.ts`

**Interfaces — Produces:**
- `segmentEnergyKwh(v: Vehicle, s: Segment, loadKg: number): number`
- `sliceSegments(segments: Segment[], fromKm: number, toKm: number): Segment[]` (tırmanış/iniş mesafeyle orantılı bölünür)
- `simulate(v: Vehicle, segments: Segment[], loadKg: number, startSoc: number): { endSoc: number; minSoc: number }` (her segment sonunda `soc = min(100, soc - kwh/usableKwh*100)`)

- [ ] **Step 1: Testleri yaz**

```ts
const e = (s: Segment) => segmentEnergyKwh(testVehicle, s, 0);
expect(e(flat(100))).toBeCloseTo(18.0, 2);
expect(e(flat(100, { speedKmh: 120 }))).toBeCloseTo(25.7, 1);
expect(e(flat(100, { tempC: 0 }))).toBeCloseTo(21.6, 2);
expect(e(flat(100, { climbM: 1000 }))).toBeCloseTo(24.06, 2);
expect(e(flat(100, { descentM: 1000 }))).toBeCloseTo(14.73, 2);
expect(simulate(testVehicle, [flat(10, { descentM: 2500 })], 0, 100).endSoc).toBe(100);
const half = sliceSegments([flat(100, { climbM: 1000 })], 25, 75);
expect(half).toEqual([flat(50, { climbM: 500 })]);
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Uygula. Formül: `taban = whPerKm90/1000*km`; `hız = (1-AERO) + AERO*(v/90)^2`; `sıcaklık = 1 + max(0,20-t)*0.01 + max(0,t-25)*0.008`; `tırmanış = (massKg+loadKg)*9.81*climbM/3.6e6/0.9`; `geri kazanım = (massKg+loadKg)*9.81*descentM/3.6e6*0.6`; sonuç `taban*hız*sıcaklık + tırmanış - geri kazanım`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `feat(engine): tüketim hesabı`

### Task 3: Şarj süresi

**Files:** Create: `packages/engine/src/charging.ts`; Test: `packages/engine/test/charging.test.ts`

**Interfaces — Produces:** `chargeMinutes(v: Vehicle, stationKw: number, fromSoc: number, toSoc: number): number` — %1 adımlarla; güç = `min(stationKw, maxDcKw, eğriden doğrusal ara değer)`.

- [ ] **Step 1: Testleri yaz**

```ts
expect(chargeMinutes(testVehicle, 50, 20, 80)).toBeCloseTo(57.6, 1);
expect(chargeMinutes(testVehicle, 300, 20, 80)).toBeCloseTo(28.8, 1);
expect(chargeMinutes(testVehicle, 50, 80, 20)).toBe(0);
const taper = { ...testVehicle, chargeCurve: [[0,100],[50,100],[100,20]] as [number,number][] };
expect(chargeMinutes(taper, 100, 70, 90)).toBeGreaterThan(chargeMinutes(taper, 100, 20, 40));
```

- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Uygula. **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `feat(engine): şarj süresi`

### Task 4: Durak planlayıcı

**Files:** Create: `packages/engine/src/planner.ts`; Modify: `index.ts`; Test: `packages/engine/test/planner.test.ts`

**Interfaces — Consumes:** Task 2 ve 3 fonksiyonları. **Produces:**

```ts
export interface PlanInput {
  vehicle: Vehicle; segments: Segment[]; stations: RouteStation[];
  startSoc: number; minArrivalSoc: number; stopReserveSoc?: number;  // yalnız yükseltir
  loadKg: number; preference: 'fastest' | 'fewest';
}
export interface Stop {
  station: Station; atKm: number; arriveSoc: number; departSoc: number; chargeMin: number;
  backup: Station | null; warning: 'no_backup' | null;
}
export type PlanResult =
  | { ok: true; stops: Stop[]; arrivalSoc: number; totalMinutes: number }
  | { ok: false; reason: 'unreachable' | 'invalid_input'; suggestion: string };
export function planTrip(input: PlanInput): PlanResult;
```

Algoritma: düğümler (istasyon, ayrılış şarjı); yalnız ileri yönde (`atKm` artan) en kısa yol araması. Ayrılış şarjı varıştan büyük, `SOC_STEP` katı, en çok 100. Etap = sapmadan dönüş + `sliceSegments` + sonraki sapma (sapma: 50 km/s, düz, komşu segmentin sıcaklığı). Tüm şarj eşiği karşılaştırmaları `1e-9` toleranslıdır (tam sınırdaki değer geçerli sayılır). Etap geçerli: `minSoc >= 5` ve durakta `endSoc >= pay`, sonda `endSoc >= max(10, minArrivalSoc)`. `fastest` maliyeti: sürüş + şarj + durak başına 5 dk. `fewest`: önce durak sayısı, sonra süre. Soketi uyuşmayan veya `powerKw` null istasyon elenir. Yedek: asıl durak dışındaki uygun istasyonlardan, asıl duraktan `pay` şarjla şarj etmeden çıkınca `endSoc >= 5` ve `minSoc >= 5` olan en yakını (geride kalan istasyon için aradaki yol ters yönde hesaplanır: segment sırası ters çevrilir, tırmanış ile iniş yer değiştirir).

- [ ] **Step 1: Testleri yaz** (`base = { vehicle: testVehicle, startSoc: 80, minArrivalSoc: 10, loadKg: 0, preference: 'fastest' }`)

```ts
// durak gerekmeyen rota
const a = planTrip({ ...base, segments: [flat(100)], stations: [] });
expect(a).toMatchObject({ ok: true, stops: [] });
// tek durak
const b = planTrip({ ...base, segments: [flat(400)], stations: [station('A', 200)] });
if (!b.ok) throw new Error(b.suggestion);
expect(b.stops).toHaveLength(1);
expect(b.stops[0].arriveSoc).toBeCloseTo(35, 1);
expect(b.stops[0].departSoc).toBe(55);
expect(b.stops[0].chargeMin).toBeCloseTo(9.6, 1);
expect(b.totalMinutes).toBeCloseTo(281.27, 1);
expect(b.stops[0].warning).toBe('no_backup');
// yedek bulunur
const c = planTrip({ ...base, segments: [flat(400)], stations: [station('A', 200), station('B', 220)] });
expect(c.ok && c.stops.every(s => s.backup !== null && s.warning === null)).toBe(true);
// güvenlik payı: km 280'de varış %17 -> beta araçta reddedilir, doğrulanmışta kabul
const d = { ...base, segments: [flat(400)], stations: [station('A', 280)] };
expect(planTrip(d).ok).toBe(false);
expect(planTrip({ ...d, vehicle: { ...testVehicle, verified: true } }).ok).toBe(true);
// zirve kuralı
const hill = [flat(50, { climbM: 2500 }), flat(10, { descentM: 2500 })];
expect(planTrip({ ...base, startSoc: 33, segments: hill, stations: [] }).ok).toBe(false);
expect(planTrip({ ...base, startSoc: 36, segments: hill, stations: [] }).ok).toBe(true);
// bilinmeyen güç / uyumsuz soket
for (const over of [{ powerKw: null }, { connectors: ['CHAdeMO' as const] }])
  expect(planTrip({ ...base, segments: [flat(400)], stations: [station('A', 200, over)] }).ok).toBe(false);
// ulaşılamaz
const f = planTrip({ ...base, startSoc: 15, segments: [flat(400)], stations: [station('A', 200)] });
expect(f).toMatchObject({ ok: false, reason: 'unreachable' });
if (!f.ok) expect(f.suggestion).toMatch(/şarj/i);
// geçersiz girdi
for (const over of [{ startSoc: 0 }, { startSoc: 101 }, { startSoc: NaN }, { segments: [] }])
  expect(planTrip({ ...base, segments: [flat(100)], stations: [], ...over })).toMatchObject({ ok: false, reason: 'invalid_input' });
// son varış alt sınırı: 0 istense de %10
expect(planTrip({ ...base, startSoc: 30, minArrivalSoc: 0, segments: [flat(100)], stations: [] }).ok).toBe(false);
// az durak
const g = planTrip({ ...base, preference: 'fewest', segments: [flat(400)], stations: [station('A', 120), station('B', 200), station('C', 280)] });
expect(g.ok && g.stops.length).toBe(1);
```

- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Uygula. **Step 4:** `npm test && npm run typecheck` → PASS.
- [ ] **Step 5:** Commit: `feat(engine): durak planlayıcı`

### Task 5: İstasyon verisi ve doğrulama raporu (spec aşama 0)

**Files:** Create: `packages/data/src/{osm,coverage,fetch}.ts`, `docs/veri-dogrulama.md`; Test: `packages/data/test/osm.test.ts`

**Interfaces — Consumes:** `Station`. **Produces:**
- `parseOverpass(json: unknown, fetchedAt: string): Station[]`
- `coverage(stations: Station[]): { total: number; withConnector: number; withPower: number; usableDc: number }` (`usableDc`: CCS2 ve güç ≥ 50)
- `npm run fetch -w packages/data` → `packages/data/out/stations.json` yazar, kapsama raporunu basar.

OSM eşlemesi: `amenity=charging_station`; `socket:type2_combo`→CCS2, `socket:type2`→Type2, `socket:chademo`→CHAdeMO (`no`/`0` sayılmaz); güç: `socket:<tür>:output` veya `charging_station:output` içindeki en büyük kW; okunamıyorsa `null`. `way` öğelerinde `center` kullanılır; koordinatsız öğe atlanır; id `osm:<type>/<id>`.

- [ ] **Step 1: Testleri yaz**

```ts
const raw = { elements: [
  { type: 'node', id: 1, lat: 40, lon: 30, tags: { amenity: 'charging_station', operator: 'X', 'socket:type2_combo': '2', 'socket:type2_combo:output': '180 kW' } },
  { type: 'way', id: 2, center: { lat: 39, lon: 32 }, tags: { amenity: 'charging_station', 'socket:type2': 'yes', 'socket:chademo': 'no', 'charging_station:output': 'bilinmiyor' } },
  { type: 'node', id: 3, tags: { amenity: 'charging_station' } },
] };
const s = parseOverpass(raw, '2026-12-03');
expect(s).toHaveLength(2);
expect(s[0]).toMatchObject({ id: 'osm:node/1', powerKw: 180, connectors: ['CCS2'], operator: 'X', source: 'osm' });
expect(s[1]).toMatchObject({ powerKw: null, connectors: ['Type2'] });
expect(coverage(s)).toEqual({ total: 2, withConnector: 2, withPower: 1, usableDc: 1 });
expect(() => parseOverpass({ remark: 'timeout' }, '2026-12-03')).toThrow();
```

- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Uygula. `fetch.ts` Overpass genel API'sine tek sorgu atar (Türkiye alanı `ISO3166-1=TR`), genel bir `User-Agent: e-rota-data` kullanır; hata veya boş sonuçta eski dosyanın üzerine yazmaz.
- [ ] **Step 4:** `npm test` → PASS; ardından `npm run fetch -w packages/data` → rapor basılır.
- [ ] **Step 5:** `docs/veri-dogrulama.md`: ölçülen sayılar; OSM, Open Charge Map ve EPDK için kullanım şartı metninin adresi, "reklam gelirli uygulamada kullanılabilir mi" sonucu (**evet / hayır / yazmıyor**) ve erişim tarihi. EPDK şartı yazmıyorsa EPDK verisi kullanılmaz.
- [ ] **Step 6:** Commit: `feat(data): OSM istasyon verisi ve doğrulama raporu`
- [ ] **Step 7: KAPI** — rakamları kullanıcıya göster. Geçme şartı: konum, güç ve soket alınabiliyor ve kullanım izni var. Kapsama yeterli mi kararı kullanıcınındır; olumsuzsa Plan 2'ye geçilmez.

### Task 6: Araç kataloğu (Task 5'ten bağımsız)

**Files:** Create: `packages/engine/src/vehicles.ts`, `packages/engine/data/vehicles.json`; Test: `packages/engine/test/vehicles.test.ts`

**Interfaces — Produces:** `validateVehicle(x: unknown): Vehicle` (geçersizse alan adını içeren hata), `loadVehicles(): Vehicle[]`.

- [ ] **Step 1: Testleri yaz**

```ts
expect(validateVehicle(testVehicle)).toEqual(testVehicle);
expect(() => validateVehicle({ ...testVehicle, usableKwh: 0 })).toThrow(/usableKwh/);
expect(() => validateVehicle({ ...testVehicle, source: '' })).toThrow(/source/);
expect(() => validateVehicle({ ...testVehicle, chargeCurve: [[50,100],[10,100]] })).toThrow(/chargeCurve/);
const all = loadVehicles();
expect(all.length).toBeGreaterThanOrEqual(5);
expect(all.every(v => v.verified === false && v.source.startsWith('https://'))).toBe(true);
expect(new Set(all.map(v => v.id)).size).toBe(all.length);
```

- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Uygula; Türkiye'de yaygın en az 5 modeli (Togg T10X ve Tesla Model Y dahil) açık kaynaklardan doldur. Kaynaksız değer yazılmaz; yayımlanmamış şarj eğrisi muhafazakâr tahmin edilir ve JSON'da `note` alanıyla belirtilir. Kaynağın kullanım şartı `docs/veri-dogrulama.md`'ye eklenir.
- [ ] **Step 4:** `npm test && npm run typecheck` → PASS.
- [ ] **Step 5:** Commit: `feat(engine): araç kataloğu`
