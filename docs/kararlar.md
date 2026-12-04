# Plan 1 (motor ve veri): verdiğim kararlar ve ertelenen eksikler

Tarih: 2026-12-03. Dal: `feat/motor-ve-veri`.

## Verdiğim kararlar (sırasıyla)

| # | Karar | Yanlışsa bedeli |
|---|---|---|
| 1 | Depoya özel git kimliği `e-rota dev <dev@e-rota.invalid>` (kişisel e-posta kullanılmadı) | Yayından önce commit yazarı değiştirilir |
| 2 | Ayrı git worktree açılmadı; yeni depoda özellik dalı yeterli | Yok; `main` yalnız belge içeriyor |
| 3 | Testlerdeki `station()` yardımcısı `detourKm: 0` olan rota istasyonu döndürür | Test verisi yeniden yazılır |
| 4 | Motor paketinin adı `@e-rota/engine`; veri paketi ona workspace ile bağlı | Küçük import değişikliği |
| 5 | `vehicles.ts` dosya sistemi kullanmaz (motor telefonda çalışacak), JSON import eder | Küçük değişiklik |
| 6 | Görev 1'de `git init` atlandı (depo zaten vardı) | Yok |
| 7 | Commit altına `Co-Authored-By: Claude Sonnet 5.5` satırı kondu | Yayından önce satır düzenlenir |
| 8 | `flat()` test yardımcısı tek parça döndürür | Yok |
| 9 | Vitest, güvenlik uyarıları (2 kritik, yalnız geliştirme) için güncel sürüme yükseltildi | Tek bağımlılık geri alınır |
| 10 | Planda olmayan bir test eklendi: aracın azami DC gücü sınırı | Fazladan test silinir |
| 11 | İstasyon gücü, istasyonun en yüksek değeri olarak tutuluyor | Şarj süreleri iyimser çıkar; "46 hızlı DC istasyonu" fazla sayılmış olabilir |
| 12 | Togg kullanılabilir batarya brütün yaklaşık %95'i (84 kWh) alındı; bizim tahminimiz | Togg menzili yaklaşık %5 düşük görünür |
| 13 | Model Y şarj eğrisi muhafazakâr tahminle değiştirildi | Model Y şarj süreleri uzun görünür |
| 14 | Yapıştırdığın model listesi "bunlar kapsansın" diye okundu; yalnız durum kaydedildi, teknik değer eklenmedi | Katalog, veri indirme izni gelene kadar 5 araçta kalır |
| 15 | Mikro mobilite araçları "kapsam dışı" | Durum alanı değiştirilir |
| 16 | İkinci liste birincinin yerini aldı; yalnız eskisinde olanlar çıkarıldı | `90841d3` commit'inden geri alınır |
| 17 | Citroën Ami yeni listede işaretsiz olsa da mikro kaldı | Segment değiştirilir |
| 18 | Seres 3 tek kayıt (Seres altında; DFSK notta) | Bir kayıt eklenir |
| 19 | Karsan e-ATAK ve e-JEST: ticari, veri bekliyor | Durum değiştirilir |
| 20 | Gövde/donanım türevleri tek kayıt, farklı adlar ayrı kayıt | Kayıtlar bölünür veya birleştirilir |
| 21 | "ticari/binek" grupları binek sayıldı (ör. E-Transit, eSprinter aileleri) | Segment değiştirilir |
| 22 | Eğik çizgili adlar ayrı kayıt; listedeki yazımlar aynen korundu; Ami ve Twizy mikro | Yeniden adlandırılır veya birleştirilir |
| 23 | Hem tırmanış hem iniş içeren yol parçasında en kötü sıralama esas alınır | Bazı geçerli planlar reddedilir veya fazladan durak çıkar |
| 24 | Duraktan geride kalan yedek istasyona dönüş, ters yol olarak hesaplanır (plandaki "düz yol sayılır" ifadesi yerine; tasarım belgesindeki güvenlik kuralı üstün) | Daha çok "yedek yok" uyarısı; düz yol varsayımı geri konur |
| 25 | Son incelemenin dört küçük bulgusu da aynı turda düzeltildi | Yok |
| 26 | İstasyon gücü kararı (11) son incelemede de korundu; soket bazında güç Plan 2'ye | Şarj süreleri iyimser |
| 27 | WLTP'den türetilen tüketim değerleri beta için yeterli sayıldı | Sürücü tahminden az şarjla varır; yayından önce kalibre edilmeli |
| 28 | Rüzgâr, yağış, trafik modellenmiyor; Plan 2 ekranı bunu yazmalı | Kötü havada planlar iyimser |
| 29 | Araç içi AC şarj sınırı modellenmiyor (katalogdaki 5 araç yalnız CCS2) | AC planlamadan önce eklenmeli |
| 30 | İstasyona sapmalar düz yol, 50 km/s; ayrılış şarjı %5 adımlı | Tepelik sapmada tüketim düşük; planlar hafif ideal dışı |
| 31 | Model listesinin içeriği, yazımı ve segmentleri senin verin olarak kaldı | Kayıtlar düzenlenir |
| 32 | Lisans notları hukuki inceleme değil; yayın engeli | İncelemesiz yayında hukuki risk |
| 33 | ~~İstasyon verisi yeterliliği (775 OSM istasyonu)~~ → karar 36 ile kapandı | — |
| 34 | Git kimliği ve commit satırı yayın anına bırakıldı | Yayından önce yazarlar yeniden yazılır |
| 35 | **Güvenlik açığı bilerek bırakıldı:** istasyon karma bir yol parçasını bölerse tırmanış/iniş orantılı paylaştırılıyor. Motorda henüz gerçek rota girdisi yok. Plan 2'nin ilk zorunlu işi: gerçek yükseklikten istasyon, zirve ve vadide bölmek | Varış şarjı güvenlik payının altına düşer (elle hesaplanan örnek: en az %20 yerine %7,3) |
| 36 | İstasyon verisinin tek kaynağı EPDK Şarj@TR listesi (03.12.2026; 37.369 soket → 13.023 istasyon, 7.781 hızlı CCS2). OSM istasyonları çıkarıldı, birleştirme yok. Kullanıcı verinin kamuya açık ve uygulamada yasal olarak kullanılabilir olduğunu bildirdi. Aynı koordinattaki soketler tek istasyon; güç DC soket varsa DC en büyüğü. Harita karoları ve OSM atfı yerinde | Lisans beyanı yanlışsa veri çıkarılır; koordinat ayrımı yan yana istasyonları ayrı sayar |
| 37 | Planlayıcıya giden adaylar seyreltilir (`thinStations`): araçla uyumsuzlar atılır, rota en fazla ~150 km dilimine bölünür (en az 5 km), her dilimde en güçlü, eşitse en az sapan istasyon kalır. 13k istasyonla İstanbul→Ankara planı 184 sn → 0,5 sn | Aynı dilimdeki daha az güçlü ama daha uygun istasyon önerilmeyebilir |
| 38 | Paket kimliği iOS ve Android için `com.erota.app` olarak kullanıcı tarafından onaylandı (2026-12-04); sürüm kapısı artık `EROTA_BUNDLE_ID_CONFIRMED` istemiyor, yalnız iki alanın bu değerde olmasını denetliyor | İlk mağaza yüklemesinden sonra değiştirilemez; yanlışsa yeni mağaza kaydı gerekir |
| 39 | Rota sunucusu ücretsiz: Oracle Cloud Always Free A1.Flex (4 çekirdek, 24 GB, uk-london-1) üzerinde Docker ile Valhalla (Türkiye OSM, Geofabrik), önünde Caddy HTTPS. Adres `https://84-8-158-16.sslip.io` (sslip.io alan adı, Let's Encrypt sertifikası) | Oracle boşta kalan ücretsiz VM'i kapatırsa veya IP değişirse rota hesaplanamaz; uygulama yeniden derlenmeli. Harita verisi elle güncellenmeli |

## Ertelenen küçük eksikler

Plan 2'den önce:
- Planlayıcı telefon için yavaş (masaüstünde 5,1 sn; 400 istasyon, 200 parça). Arama O(N²×şarj adımı), aynı bacakları tekrar hesaplıyor.
- Karma parça bölme açığı (karar 35).
- `fetch.ts`: "hata/boş sonuçta üzerine yazma" testsiz; hata olursa `stations.json.tmp` kalıyor; çok küçülmüş sonuç yine üzerine yazıyor.
- `osm.ts`: birimsiz veya W birimli güç okunmuyor ve sayılmıyor; boş istasyon adı boş kalıyor.
- `Vehicle` tipinde not alanı yok, ekran açıklamaları okuyamaz.
- Telefon paketleyicisinde JSON import biçimi denenmedi.

Yayın engelleri:
- `stations.json` atfı artık kaynağa göre yazılıyor (EPDK); ayrıntılı lisans metni hukuki incelemeye kalır.
- Atıf ekranı (OSM, Open EV Data, Wikipedia CC BY-SA) yapılmadı.

Diğer:
- `esbuild` kurulum betiği uyarısı.
- Kök `package.json` Node alt sürümü belirtmiyor (öneri: >=22.12).
- `GRAVITY` ve `JOULES_PER_KWH` `energy.ts` içinde yerel sabit.
- `sliceSegments` için boş veya rota dışı aralık testi yok.
- 0 kW istasyon gücü sonsuz, negatif güç negatif süre verir (çağıranlar eliyor).
- `charging.ts` yorumu eğrinin artan sırada olması gerektiğini söylemiyor; güç her %1 adımın ortasında örnekleniyor.
- `planner.ts` içinde gereksiz bir tip dönüşümü.
- `loadVehicles` paylaşılan nesneleri döndürüyor.
- Togg `maxDcKw` notu en.wikipedia "180 kW'a kadar" ifadesine atıf vermeli; çelişen 85,0 kWh yalnız belgede.
- Model listesi: ticari üyeliği yalnız toplam sayıyla (26) test ediliyor; bazı listeden gelen notlar test edilmiyor; fazladan alanlar (ör. yanlış yazılmış `vehicleID`) kabul ediliyor; "SsangYong" marka adının içinde.
- Plan belgesindeki `simulate` anlatımı eski formülü gösteriyor.
- `segments` içinde `null` öğe veya `vehicle: null` hâlâ `invalid_input` yerine `TypeError` veriyor.
- `isChargeCurve` dışa açık hale geldi.
- Görev 1 raporu "`npm test` testsizken 0 döner" diyor; yanlış, 1 döner.

Sonradan düzeltilenler (`91581f1`): `constants.ts` uyarı başlığı, bozuk `connectors` alanında hata, iki ve daha çok duraklı plan testi, boş şarj eğrisinin reddi.

## Doğrulanmamış noktalar

- 90 km/s tüketim değerleri o hızda ölçülmedi; tahmin oranlarının kaynağı yok.
- "Türkiye'de yaygın" seçimi satış verisine dayanmıyor; model listesindeki satış durumu doğrulanmadı.
- Araç kütleleri farklı kaynaklardan; Open EV Data'nın asıl kaynağı belirsiz.
- Bir haber sitesi (webtekno, 2026-06-16) Togg kapasitesini 89,6 veriyor.
- Katalogda Model Y arkadan çekiş ve Togg standart menzil yok.

## Görev 6: web önizlemesi (2026-12-03)

- Web'de Planla, Plan (örnek güzergâh), Yolculuk ve Profil ekranları 375x812 boyutunda açıldı; konsolda hata kalmadı.
- Web'de `BackHandler` kullanılmıyor (`Platform.OS === 'web'` ise dinleyici kurulmuyor).
- Logo `aria-hidden` ile işaretlendi (react-native-web `accessibility*` yerine `aria-*` istiyor).
- Paylaşılan `BambooMM/.claude/launch.json` başka bir oturuma ait olduğu için düzenlenmedi; web sunucusu elle başlatıldı. İsterseniz oraya `e-rota-web` girdisi (`npx expo start --web --port 8081`, klasör `apps/mobile`) eklenebilir.
