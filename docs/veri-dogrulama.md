# İstasyon verisi doğrulama raporu (aşama 0)

Tarih: 2026-12-03. Bu rapor hukuki görüş değildir; okunan sayfalarda ne yazdığını aktarır.

## 1. Ölçülen sayılar (OpenStreetMap)

Kaynak: Overpass genel API'si (`https://overpass-api.de/api/interpreter`), Türkiye alanı (`ISO3166-1=TR`), `amenity=charging_station`. Tek sorgu.

`npm run fetch -w packages/data` çıktısı:

```
Çekilme zamanı: 2026-12-03T10:06:09.263Z
OSM veri tarihi: 2026-12-03T10:04:51Z
Overpass öğe sayısı: 775
Koordinatsız veya uygunsuz olduğu için atlanan: 0
Toplam istasyon (konumlu): 775
Soket bilgisi olan: 297 (%38,3)
Güç bilgisi olan: 51 (%6,6)
Kullanılabilir DC (CCS2 ve en az 50 kW): 46 (%5,9)
```

Aynı `packages/data/out/stations.json` dosyasından ek döküm (komut `e-rota` kökünde çalıştırılır):

```
node -e "const s=require('./packages/data/out/stations.json');const r=(a,f,t=s)=>{const n=t.filter(f).length;console.log(a+': '+n+' / '+t.length+' (%'+(100*n/t.length).toFixed(1).replace('.',',')+')')};const c=s.filter(x=>x.connectors.includes('CCS2'));r('CCS2',x=>x.connectors.includes('CCS2'));r('Type2',x=>x.connectors.includes('Type2'));r('CHAdeMO',x=>x.connectors.includes('CHAdeMO'));r('Soketi bilinmeyen',x=>!x.connectors.length);r('Gücü bilinmeyen',x=>x.powerKw===null);r('İşletmecisi yazılı',x=>x.operator!==null);r('CCS2 içinde gücü bilinmeyen',x=>x.powerKw===null,c);r('CCS2 içinde gücü 50 kW altında',x=>x.powerKw!==null&&x.powerKw<50,c)"
```

```
CCS2: 63 / 775 (%8,1)
Type2: 241 / 775 (%31,1)
CHAdeMO: 12 / 775 (%1,5)
Soketi bilinmeyen: 478 / 775 (%61,7)
Gücü bilinmeyen: 724 / 775 (%93,4)
İşletmecisi yazılı: 479 / 775 (%61,8)
CCS2 içinde gücü bilinmeyen: 16 / 63 (%25,4)
CCS2 içinde gücü 50 kW altında: 1 / 63 (%1,6)
```

Okuma kuralları:

- Soket: `socket:type2_combo` (CCS2), `socket:type2` (Type2), `socket:chademo` (CHAdeMO); değeri `no` veya `0` olan sayılmaz. Diğer soket etiketleri okunmaz.
- Güç: mevcut soketlerin `socket:<tür>:output` değerleri ile `charging_station:output` içindeki en büyük kW. "kW" birimi yazmayan değer okunamaz sayılır.
- Güç istasyon düzeyindedir; en büyük değerin CCS2 soketine ait olduğu garanti değildir. "Kullanılabilir DC" sayısı bu yüzden iyimser olabilir.
- Gücü veya soketi bilinmeyen istasyon plana alınmaz.
- Bu sayılar yalnız OSM'de kayıtlı olanı gösterir; Türkiye'deki gerçek istasyon sayısıyla karşılaştırma yapılmadı.

## 2. Kullanım şartları

Soru: Veri, reklam gelirli uygulamada kullanılabilir mi?

| Kaynak | Sonuç | Karar |
|---|---|---|
| OpenStreetMap | **evet** (şartlı) | Kullanılır |
| Open Charge Map | **yazmıyor** | Şimdilik kullanılmaz |
| EPDK / Şarj@TR | **yazmıyor** | Kullanılmaz |

### 2.1 OpenStreetMap: evet (şartlı)

Okunan adresler (erişim 2026-12-03):

- https://www.openstreetmap.org/copyright
- https://opendatacommons.org/licenses/odbl/1-0/
- https://osmfoundation.org/wiki/Licence/Attribution_Guidelines
- https://dev.overpass-api.de/overpass-doc/en/preface/commons.html

Bulgu: ODbL 3.1, hakların ticari kullanımı açıkça kapsadığını yazar ("explicitly include commercial use"). "Reklam" ayrıca anılmıyor; sonuç ticari kullanım izninden çıkar.

Şartlar:

- Atıf: "© OpenStreetMap contributors (ODbL)" gösterilir ve verinin Open Database License altında olduğu belli edilir. Atıf kılavuzuna göre haritada genellikle köşede durur; daraltılırsa "(i)" düğmesi veya "Hakkında" menüsünden bulunabilmelidir.
- Aynı lisansla paylaşım (ODbL 4.4): kamuya açık kullanılan türetilmiş veritabanı (ör. dağıtacağımız `stations.json`) ODbL altında olmalıdır.
- Erişim (ODbL 4.6): türetilmiş veritabanının veya yapılan değişikliklerin makine okunur kopyası alıcılara sunulmalıdır; internetten dağıtılırsa ücretsiz.
- Başka bir kaynak bu veriyle birleştirilirse lisans uyumu ayrıca incelenmelidir (bu raporda incelenmedi).
- Overpass genel sunucusu: kılavuz, OSM haritacıları dışındaki kitleye dönük bir uygulamanın arka uç olarak genel sunuculara dayanmasını sorunlu kullanım sayar. Uygulama Overpass'a doğrudan bağlanmamalı; veri seyrek, zamanlanmış bir işle çekilip dosya olarak dağıtılmalıdır.

### 2.2 Open Charge Map: yazmıyor

Okunan adresler (erişim 2026-12-03):

- https://beta.openchargemap.org/about/terms
- https://beta.openchargemap.org/develop
- https://beta.openchargemap.org/about
- https://creativecommons.org/licenses/by/4.0/

`https://openchargemap.org/site/about/terms` açılamadı (bağlantı kurulamadı); metin projenin `beta` alt alanından okundu (şartların güncelleme tarihi sayfada 01/04/2022). Yayından önce ana alandaki metinle karşılaştırılmalıdır.

Bulgu: Şart metni reklam veya ticari kullanım hakkında bir şey yazmıyor. Yazdıkları:

- Kullanıcıların girdiği veri CC BY 4.0 altındadır. CC BY 4.0 özet sayfası ticari amaç dahil her amaçla paylaşım ve uyarlamaya izin verir ("even commercially").
- Üçüncü taraf sağlayıcılardan aktarılan veri aynı şartlarda değildir; hakları ilgili sağlayıcıdadır.
- Uygulamada ilgili veri sağlayıcının atfı, lisans şartlarıyla birlikte, son kullanıcıya görünür olmalıdır.
- Proje kendini ticari olmayan ve kâr amacı gütmeyen bir hizmet olarak tanımlar.

Yani kullanıcı katkısı veri için CC BY 4.0 izni vardır, fakat veri kümesinin tamamı ve API hizmeti için reklam gelirli kullanım izni açıkça yazmıyor. API belgeleri ve API anahtarı şartları okunmadı; hesap veya anahtar açılmadı. Türkiye için kayıt sayısı ölçülmedi.

### 2.3 EPDK / Şarj@TR: yazmıyor, kullanılmaz

Okunan adresler (erişim 2026-12-03):

- https://apigateway.epdk.gov.tr/sarjIstasyonlari?swagger (yalnız API tanımı; veri uç noktası çağrılmadı)
- https://www.alomaliye.com/wp-content/uploads/2022/04/sarj-hizmeti-yonet-23-03-2026.pdf (Şarj Hizmeti Yönetmeliği'nin üçüncü taraf sitedeki birleştirilmiş kopyası; resmî kaynaktan teyit edilmedi)
- https://www.epdk.gov.tr/ (ana sayfada kullanım şartı bağlantısı bulunamadı)
- https://apps.apple.com/tr/app/%C5%9Farj-tr/id1619940330 (kullanım şartı veya veri lisansı yok)

Açılamayan: https://sarjtr.epdk.gov.tr/ (HTTP 403).

Bulgu:

- API tanımında kullanım şartı, lisans veya dönen alanların açıklaması yok.
- Yönetmelik madde 30, Kurumun istasyon konumu, soket, güç, uygunluk ve fiyat bilgilerinin yayımlandığı bir serbest erişim platformu işleteceğini yazar. Madde 18(4), toplanan veriyi kullanma, yayımlama ve kamuya açma hakkını **Kuruma** verir.
- Okunan metinlerde üçüncü tarafın bu veriyi kendi uygulamasında, hele reklam gelirli bir uygulamada, yeniden kullanabileceğine dair bir izin bulunamadı.

Sonuç: Şart yazmadığı için EPDK verisi kullanılmaz. İleride kullanmak için EPDK'dan yazılı onay gerekir.

## 3. Kapı (kullanıcı kararı)

Geçme şartı: konum, güç ve soket alınabiliyor ve kullanım izni var.

- Konum: alınabiliyor.
- Soket: alınabiliyor, ancak istasyonların %38,3'ünde var.
- Güç: alınabiliyor, ancak istasyonların yalnız %6,6'sında var.
- Planlamada kullanılabilir DC istasyon: 46 / 775 (%5,9).
- Kullanım izni: OSM için var (yukarıdaki şartlarla).

Bu kapsamın yeterli olup olmadığına **kullanıcı karar verir**. Karar olumsuzsa Plan 2'ye geçilmez; seçenekler sağlayıcılarla anlaşma, EPDK'dan yazılı onay veya başka bir açık veri kaynağıdır.

## 4. Araç verisi (`packages/engine/data/vehicles.json`)

Bütün araçlar `verified: false`. Hiçbir değer araç üzerinde ya da üretici belgesiyle doğrulanmadı. Yorumlanan ve tahmin edilen değerler her aracın `note` alanında yazar. "Türkiye'de yaygın" seçimi bir satış verisine dayanmıyor, varsayımdır.

| Kaynak | Ne alındı | Lisans | Ticari uygulamada kullanım | Atıf | Aynı lisansla paylaşım |
|---|---|---|---|---|---|
| Open EV Data (KilowattApp) | Model Y, MG4, Megane, Kona: kapasite, tüketim, DC güç, soket; Kona şarj eğrisi | "MIT License with Attribution Requirement" | evet (şartlı) | zorunlu | yazmıyor |
| Vikipedi (fr) | Togg T10X: nominal kapasite, tüketim, ağırlık, DC güç, 20-80 süresi | CC BY-SA 4.0 | evet (şartlı) | zorunlu | zorunlu (uyarlamalarda) |
| Vikipedi (en) | Model Y, MG4, Megane, Kona ağırlıkları; Togg soket türü | CC BY-SA 4.0 | evet (şartlı) | zorunlu | zorunlu (uyarlamalarda) |

Kendi muhafazakâr tahminlerimiz:

- Togg T10X `usableKwh` = 84: kaynaktaki nominal 88,5 kWh değerinin yaklaşık %95'i. Kaynak kullanılabilir kapasiteyi nominalle aynı gösteriyor; bu iyimser bulundu. Tüketim (16,9 kWh/100 km) WLTP kökenli (88,5 kWh / 523 km) ve düşürülmedi.
- Model Y şarj eğrisi: Open EV Data'da yayımlanan eğri (%0-50 arası sabit 250 kW, %10-80 yaklaşık 15 dk) gerçekçi olmayacak kadar iyimser bulunduğu için reddedildi.
- Togg, Model Y, MG4 ve Megane eğrileri: SOC 0/20/50/80/100 için maxDcKw'nin %50/%70/%55/%30/%8'i, aşağı yuvarlanmış.

Okunan adresler (erişim 2026-12-03):

- https://raw.githubusercontent.com/KilowattApp/open-ev-data/master/data/ev-data.json
- https://raw.githubusercontent.com/KilowattApp/open-ev-data/master/LICENSE
- https://github.com/KilowattApp/open-ev-data
- https://fr.wikipedia.org/wiki/Togg_T10X
- https://en.wikipedia.org/wiki/Togg_T10X
- https://en.wikipedia.org/wiki/Tesla_Model_Y
- https://en.wikipedia.org/wiki/MG4_EV
- https://en.wikipedia.org/wiki/Renault_Megane_E-Tech_Electric
- https://en.wikipedia.org/wiki/Hyundai_Kona
- https://en.wikipedia.org/wiki/Wikipedia:Copyrights
- https://creativecommons.org/licenses/by-sa/4.0/deed.en

Yükümlülükler (yayından önce yapılacak):

- Open EV Data: lisans bildirimi eklenmeli ve Hakkında sayfasında, belgelerde ya da README'de görünür atıf verilmeli: "Open EV Data (https://github.com/KilowattApp/open-ev-data)", Copyright (c) 2024 Tijs Teulings.
- Vikipedi: atıf, lisans bağlantısı (https://creativecommons.org/licenses/by-sa/4.0/) ve değişiklik yapıldığının belirtilmesi gerekir. Uyarlanan içerik aynı lisansla dağıtılmalıdır. Tek tek sayısal değerlerin bu şartın kapsamına girip girmediği hukuki bir sorudur, burada karara bağlanmadı.
- Open EV Data'nın verinin nereden geldiği, tüketim değerinin test koşulu ve eğrilerin ölçüm olup olmadığı konusunda açıklaması: yazmıyor.

Okunup veri kaynağı olarak kullanılmayanlar:

- https://togg.com.tr/en/t10x ve https://togg.com.tr/en/privacy-and-legal: fikri haklar Togg'a ait, açık lisans yazmıyor.
- https://ev-database.org/car/3302/TOGG-T10X-Long-Range-RWD: açık veri değil, kullanım izin gerektiriyor. Togg Uzun Menzil için kullanılabilir kapasitenin nominalin altında olduğuna işaret ediyor; rakamı kataloğa alınmadı.

### 4.1 Türkiye model listesi (`packages/engine/data/models-tr.json`)

Liste kullanıcıdan 2026-12-03 tarihinde alındı (aynı gün verilen yeni birleşik liste öncekinin yerini aldı). Modellerin Türkiye'de satışta olup olmadığı doğrulanmadı. Listede teknik değer yoktur.

Toplam 199 kayıt:

- Segment: 154 binek, 26 ticari, 19 mikro.
- Durum: 5 katalogda, 175 veri bekliyor, 19 kapsam dışı (mikro mobilite).

"Katalogda" yalnız `vehicles.json` içindeki tek varyantın bulunduğunu gösterir; o modelin diğer varyantları kapsanmaz.
