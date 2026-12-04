# e-rota Mobil Uygulama Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Motorun güvenlik açığını kapatıp, haritalı bir Expo (iOS + Android) uygulaması ve mağaza hazırlık dosyaları üretmek.

**Architecture:** `packages/engine` hesap yapar. Yeni `packages/route` saf TypeScript'tir: yükseklik profilinden parça üretir, istasyonları güzergâha oturtur, rota ve yükseklik sağlayıcılarını arayüz arkasında tutar. `apps/mobile` yalnız ekran, harita, konum ve saklamadır.

**Tech Stack:** Expo ~58.1.1, React 19.3.0, React Native 0.88.1, @maplibre/maplibre-react-native 11.5.2, OpenFreeMap karoları, Valhalla uyumlu rota istemcisi, AWS Terrain Tiles (terrarium), Vitest 5.

**Spec:** `docs/superpowers/specs/2026-12-03-e-rota-design.md`

## Global Constraints

- Harcama yok. Hesap açma, şart kabul etme, giriş, imza anahtarı üretme, mağazaya yükleme, push yok.
- Durak varış payı doğrulanmamış araçta en az %20, doğrulanmışta %15; hedefe varış en az %10; yol boyunca ve yedeğe en az %5.
- Plan yoksa uydurma plan gösterilmez; neden ve öneri gösterilir.
- Doğrulanmamış araç "tahmini", uygulama "beta" etiketlidir. Rüzgâr, yağış, trafik ve istasyon arızasının hesaba katılmadığı plan ekranında yazar.
- İstasyon verisi yalnız OpenStreetMap; atıf "© OpenStreetMap contributors (ODbL)" hem veri dosyasında hem uygulamada.
- Rota servisi adresi yapılandırmadan gelir; varsayılan boştur. Kamuya açık demo sunucuları koda gömülmez.
- Open-Meteo, Overpass (uygulama içinden), Nominatim, OSMF karoları kullanılmaz.
- Reklam, üyelik, yorum, Gemini bu planda yok (hesap ve anahtar gerektirir).
- Kullanıcıya görünen metinler Türkçe.
- Üretim kodu, başarısız testi görülmeden yazılmaz (ekran bileşenleri hariç; onlar tarayıcıda doğrulanır).

## Review Focus

1. Karma (tırmanış + iniş) parça ortadan bölünürse, ileri ve ters yönde varış şarjı gerçeğin altında hesaplanmalı, asla üstünde değil. (Görev 1)
2. Yükseklik verisi alınamazsa düz yol varsayılıp plan üretilmemeli; hata gösterilmeli. (Görev 3)
3. Rota servisi yapılandırılmamış, erişilemez veya bozuk yanıt verirse anlaşılır Türkçe hata çıkmalı, çökme olmamalı. (Görev 3)
4. Güzergâhtan uzak veya gücü bilinmeyen istasyon plana girmemeli. (Görev 2)
5. Telefondaki bozuk veya eski biçimli kayıtlı plan uygulamayı açılışta düşürmemeli. (Görev 4)

---

### Task 1: Güvenli parça bölme

**Files:** Modify `packages/engine/src/energy.ts`, `packages/engine/src/planner.ts` (findBackup); Test `packages/engine/test/energy.test.ts`.

**Interfaces:** Produces `sliceSegments(segments: Segment[], fromKm: number, toKm: number, reverse?: boolean): Segment[]`. Kısmi alınan ve hem `climbM>0` hem `descentM>0` olan parçada: tırmanışın tamamı, inişin hiçbiri. `reverse` verilirse sıra ters çevrilir ve tırmanış/iniş **bu kuraldan önce** yer değiştirir. Tam alınan veya tek yönlü parça eskisi gibi.

- [ ] Testler: `100 km, climbM 1000, descentM 1000` parçasının `0..50` dilimi `climbM 1000, descentM 0`; `reverse` ile aynı dilim `climbM 1000, descentM 0`; `climbM 400, descentM 1000` için ters dilim `climbM 1000, descentM 0`; tam dilim değişmez; yalnız tırmanışlı parça orantılı.
- [ ] `npx vitest run packages/engine/test/energy.test.ts` → FAIL.
- [ ] Uygula; `findBackup` geride kalan yedek için `sliceSegments(..., true)` kullansın.
- [ ] `npm test && npm run typecheck` → PASS. Eski beklentiyi değiştiren test varsa ledger'a Ruling yaz.
- [ ] Commit `fix(engine): karma parça bölünürken en kötü durum`.

### Task 2: Güzergâh paketi — geometri, parçalar, istasyon eşleme, yerler

**Files:** Create `packages/route/{package.json,src/{index.ts,geo.ts,segments.ts,corridor.ts,places.ts},test/{geo,segments,corridor,places}.test.ts}`.

**Interfaces:** Consumes `Segment`, `Station`, `RouteStation` from `@e-rota/engine`. Produces:
- `type LatLon = { lat: number; lon: number }`
- `haversineKm(a, b): number`; `cumulativeKm(line: LatLon[]): number[]`; `pointAtKm(line, km): LatLon`; `decodePolyline(encoded: string, precision?: number /*6*/): LatLon[]`
- `matchStations(line: LatLon[], stations: Station[], maxOffKm = 5): RouteStation[]` — en yakın izdüşüm; `detourKm = düz mesafe × 1.4`; `atKm` sıralı; `powerKw` null veya ≤0 olanlar çıkar.
- `type Sample = { km: number; elevM: number }`; `type SpeedSpan = { fromKm: number; toKm: number; speedKmh: number }`
- `buildSegments(input: { samples: Sample[]; speeds: SpeedSpan[]; breakKm: number[]; tempC: number; cruiseKmh: number; maxLenKm?: number /*10*/ }): Segment[]` — kesme noktaları: her `breakKm`, her `maxLenKm`, hız aralığı sınırları ve 30 m'yi aşan zirve/vadi. Parça içi tırmanış/iniş örnek farklarının toplamı. Yol hızı ≥80 ise `max(yol hızı, cruiseKmh)`, değilse yol hızı. Kesme noktasında yükseklik doğrusal ara değer.
- `PLACES: { name: string; lat: number; lon: number }[]` (81 il merkezi, yaklaşık); `searchPlaces(query: string, limit = 8)` Türkçe büyük/küçük harf ve aksan duyarsız.

- [ ] Testler: bir enlem derecesi ≈111,2 km; bilinen polyline çözümü; güzergâhtan 3 km istasyon girer (`detourKm` ≈4,2), 8 km girmez, gücü `null` girmez; 0→500 m→0 profilli 40 km'de zirve sınır olur ve toplam tırmanış 500, iniş 500; `breakKm` her biri bir parça sınırıdır; toplam mesafe korunur; hız 100, cruise 120 → 120; hız 50 → 50; `searchPlaces('istanb')` ilk sonuç "İstanbul"; 81 yer, hepsi 35.8–42.2 N, 25.6–44.9 E.
- [ ] FAIL gör, uygula, PASS gör.
- [ ] Commit `feat(route): geometri, parçalar, istasyon eşleme, il listesi`.

### Task 3: Sağlayıcılar, planlama akışı, istasyon dosyası

**Files:** Create `packages/route/src/{router.ts,elevation.ts,journey.ts}`, tests aynı adla; `packages/data/src/bundle.ts`, `packages/data/test/bundle.test.ts`; üretilen `apps/mobile/assets/data/stations.json`.

**Interfaces:** Produces:
- `type RouteResult = { line: LatLon[]; distanceKm: number; speeds: SpeedSpan[] }`
- `interface Router { route(from: LatLon, to: LatLon): Promise<RouteResult> }`; `valhallaRouter(baseUrl: string, fetchFn?): Router | null` (boş adres → null). `POST {base}/route`, `costing: 'auto'`, `units: 'kilometers'`, shape polyline6, manevra `length`/`time`/`begin_shape_index`/`end_shape_index`.
- `interface Elevation { sample(points: LatLon[]): Promise<number[]> }`; `terrariumElevation(decodePng: (bytes: ArrayBuffer) => { width: number; data: Uint8Array | Uint16Array; channels: number }, fetchFn?): Elevation` — zoom 10, `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`, yükseklik `R*256+G+B/256-32768`, aynı karo bir kez indirilir.
- `class JourneyError extends Error` (Türkçe mesaj)
- `planJourney(req: { from: LatLon; to: LatLon; vehicle: Vehicle; stations: Station[]; startSoc; minArrivalSoc; loadKg; tempC; cruiseKmh }, deps: { router: Router; elevation: Elevation }): Promise<{ route: RouteResult; options: { key: 'fastest' | 'fewest'; result: PlanResult }[] }>` — 500 m'de bir örnek.
- `type StationFile = { attribution: string; license: 'ODbL-1.0'; licenseUrl: string; fetchedAt: string; stations: Station[] }`; `makeStationFile(stations: Station[]): StationFile` (`fetchedAt` = en yeni `updatedAt`; boş liste hata).

- [ ] Testler (sahte `fetchFn`): boş adres → null; örnek Valhalla yanıtı doğru `line`, `distanceKm`, `speeds`; HTTP 500, ağ hatası, `{}` yanıtı → `JourneyError`; terrarium (128,0,0) → 0 m ve karo başına tek istek; karo 404 → `JourneyError`; `planJourney` yükseklik hatasında reddeder (plan dönmez); kısa güzergâhta iki seçenek de `ok`; atıf metni "© OpenStreetMap contributors (ODbL)".
- [ ] FAIL gör, uygula, PASS gör.
- [ ] `npm run bundle -w @e-rota/data` mevcut `out/stations.json`'dan uygulama dosyasını üretir.
- [ ] Commit `feat(route): rota ve yükseklik sağlayıcıları, planlama akışı`.

### Task 4: Expo uygulaması

**Files:** Create `apps/mobile/` (`package.json`, `app.config.ts` veya `app.json`, `index.ts`, `App.tsx`, `metro.config.js`, `tsconfig.json`, `src/{theme.ts,config.ts,storage.ts,format.ts,png.ts}`, `src/screens/{Plan,Result,Station,Trip,Profile}Screen.tsx`, `src/components/{Logo,TeslaBackdrop,RouteMap,RouteMap.web,ui}.tsx`), `apps/mobile/test/{storage,format}.test.ts`. Modify kök `package.json` (workspaces), `tsconfig.json`, `.gitignore`.

**Interfaces:** Consumes Task 2–3. Produces `parseSavedPlan(raw: string | null): SavedPlan | null` (bozuk/eski → null); `formatDuration(min): string` ("4 sa 24 dk"); `formatSoc(x): string` (aşağı yuvarlar, "%20"); `navigationUrl(lat, lon, platform: 'ios'|'android'|'web'): string`; `config.routerUrl` = `process.env.EXPO_PUBLIC_ROUTER_URL ?? ''`.

- [ ] Testler: `parseSavedPlan` için `null`, `'{'`, `'{"v":0}'`, geçerli kayıt; `formatSoc(19.99)==='%19'`; `formatDuration(264)`; üç platform için navigasyon adresi hedef koordinatı içerir.
- [ ] FAIL gör, uygula, PASS gör.
- [ ] Ekranlar (spec 1–5): Planla (konumum / il arama, araç, şarj, en az varış, sıcaklık, hız, yük), Plan (En hızlı / En az mola; durak kartları, yedek, uyarılar, harita), İstasyon, Yolculuk (sıradaki durak, harici navigasyon, elle şarj girip yeniden hesap), Profil (araç, veri tarihi, atıflar, uyarılar). Rota servisi boşsa Planla ekranı bunu söyler ve yalnız açıkça etiketli "örnek güzergâh (deneme)" sunar. Konum izni yoksa elle seçim. Veri 90 günden eskiyse uyarı. Tasarım: koyu tema, yeni logo, hafif Tesla silüeti (demodan).
- [ ] `npx expo export --platform android` ve `--platform ios` → hatasız paket.
- [ ] Commit `feat(mobile): Expo uygulaması`.

### Task 5: Simge, açılış ekranı, mağaza dosyaları, sürüm kapısı

**Files:** Create `apps/mobile/assets/{icon,adaptive-icon,splash-icon,favicon}.png`, `apps/mobile/scripts/{make-icons.mjs,release-check.mjs}`, `apps/mobile/test/release-check.test.ts`, `apps/mobile/eas.json`, `docs/magaza/{magaza-metni.md,gizlilik-politikasi.md,veri-beyani.md,yukleme-adimlari.md}`.

**Interfaces:** Produces `releaseBlockers(env: Record<string,string|undefined>, appJson): string[]`; komut `npm run release:check -w e-rota-mobile` engel varsa 1 döner.

- [ ] Testler: rota adresi yoksa engel listelenir; `https` olmayan adres engel; yer tutucu paket kimliği onaylanmamışsa (`EROTA_BUNDLE_ID_CONFIRMED` yok) engel; veri izni/yeterliliği onayı (`EROTA_DATA_APPROVED`) yoksa engel; hepsi tamam → boş liste.
- [ ] FAIL gör, uygula, PASS gör.
- [ ] Simgeler SVG'den üretilir (1024×1024 `icon.png`, alfa yok).
- [ ] Commit `feat(mobile): simge, mağaza dosyaları, sürüm kapısı`.

### Task 6: Derleme ve doğrulama

- [ ] `npm test && npm run typecheck` → PASS.
- [ ] `npx expo-doctor` çıktısı okunur; sorunlar düzeltilir veya ledger'a yazılır.
- [ ] Web önizleme `.claude/launch.json` ile açılır: konsol temiz, beş ekran gezilir, harita görünür, mobil boyutta ekran görüntüsü.
- [ ] `npx expo prebuild --platform android` + `gradlew assembleRelease` (debug imzalı, yalnız deneme). Başarısızsa neden raporlanır.
- [ ] `docs/kararlar.md` güncellenir; commit.
