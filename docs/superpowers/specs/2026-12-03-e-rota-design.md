# e-rota — Tasarım Belgesi (v1, onay bekliyor)

Tarih: 2026-12-03

## 1. Amaç

Elektrikli araç sürücüsü A'dan B'ye giderken nerede mola vereceğini, hangi istasyonda ne kadar şarj edeceğini önceden bilsin ve yolda kalmasın.

**İş hedefi:** iOS ve Android'de yayınlamak; mobil reklamlardan ve bir süre sonra şarj hizmeti sağlayıcılarının özel reklamlarından gelir elde etmek.

## 2. Hedefler, hedef olmayanlar, kaçınılacaklar

**İlk sürümde var:** araç seçimi, GPS konumundan veya seçilen noktadan rota, şarj durakları ve süre/maliyet tahmini, istasyon detayı, yorum/puan/arıza bildirimi, harici navigasyona aktarma, mobil reklam.

**İlk sürümde yok:** uygulama içi ödeme, istasyon rezervasyonu, adım adım kendi navigasyonumuz, CarPlay/Android Auto, Türkiye dışı rotalar, sağlayıcı reklam paneli.

**Kaçınılacaklar (olursa ürün başarısız sayılır):**
- Yanlış tahmin yüzünden sürücünün yolda kalması.
- Reklam veren istasyonun güvenli veya doğru planı bozacak şekilde öne alınması.
- "Sponsorlu" olduğu belli olmayan reklam.
- Sürüş sırasında dikkat dağıtan reklam.

## 3. Kısıtlar ve doğrulanmamış varsayımlar

- **İstasyon verisi doğrulanmadı.** EPDK Şarj@TR uygulaması konum, güç, fiyat ve doluluk gösteriyor. `https://apigateway.epdk.gov.tr/sarjIstasyonlari` için bir Swagger tanımı var; dönen alanlar, kimlik doğrulama ve kullanım şartları (özellikle reklam gelirli uygulamada kullanım) belgede yazmıyor.
- Yasal: KVKK (konum ve üyelik verisi), iOS App Tracking Transparency, reklam izni ekranı, Apple ve Google mağaza kuralları (kullanıcı içeriği için şikâyet/engelleme, hesap silme).
- Gemini ücretsiz katmanının istek limitleri ve veri kullanım şartları yayından önce güncel metinden kontrol edilecek.

### Kullanıcıdan gelen kısıtlar
- Kullanıcının görüşü: EPDK ve Türkiye'deki şarj şirketleri istasyon konumlarını harita ve navigasyonlarda kamu yararına açıkça paylaşıyor, izin gerekmez. **Henüz doğrulanmadı:** haritada görünen veri, reklam gelirli bir uygulamada yeniden kullanılabileceği anlamına gelmeyebilir. Aşama 0'da kaynağın kullanım şartı kontrol edilir.
- Bütçe sıfır: geliştirme Claude ile yürür, ücretli servis kullanılmaz. Ücretsiz katmanların limitleri ve ticari kullanım izni her servis için kontrol edilir.
- Apple ve Google geliştirici hesapları şirket adına mevcut.
- Test aracı yok.

### Sıfır bütçeye göre kararlar (benim)
- Hesap motoru telefonda çalışır (TypeScript); ayrı ücretli sunucu yok.
- İstasyon verisi için önce lisansı açık kaynaklar (OpenStreetMap, Open Charge Map; atıf şartlarıyla) ve şartı uygunsa EPDK verisi kullanılır. Veri, zamanlanmış ücretsiz bir işle güncellenen dosya olarak dağıtılır.
- Üyelik ve yorumlar Supabase ücretsiz katmanında tutulur.
- Harita, rota, yükseklik, hava ve Gemini için yalnız ticari kullanıma izin veren ücretsiz seçenekler alınır. Limit dolarsa özellik kısılır, para harcanmaz.

## 4. Yaklaşımlar

| Yaklaşım | Artı | Eksi |
|---|---|---|
| Web (PWA) | Hızlı çıkar, tek kod | Arka plan konumu zayıf, mağaza reklam geliri yok |
| **Mobil (seçildi)** | Mağazada görünürlük, mobil reklam geliri, ileride arka plan konumu ve bildirim | Daha uzun sürer, mağaza süreci var |
| Önce web, sonra mobil | Erken deneme | Ekranlar yeniden yazılır |

**Seçim (kullanıcı):** iOS ve Android için mobil uygulama; hedef reklam geliri.

**Teknoloji (benim kararım):** React Native + Expo (tek kodla iki platform). Native Swift/Kotlin iki ayrı kod demek; Flutter da uygundur ama belirgin bir üstünlüğü yok.

## 5. Yapı

```
Açık istasyon verisi ──► zamanlanmış güncelleme ──► veri dosyası
                                                       │
Mobil uygulama [Hesap motoru + araç kataloğu] ◄────────┤
   ├─ Harita/rota, yükseklik, hava (ücretsiz servisler)
   ├─ Supabase (üyelik, yorum, rapor)
   ├─ Gemini (anlatım, özet; anahtar uygulamaya gömülmez)
   └─ Reklam SDK (AdMob)
```

Benim kararlarım: veritabanı ve üyelik Supabase; harita ve rota sağlayıcısı kullanım şartına göre planlama aşamasında seçilir; istasyon verisi sağlayıcıdan bağımsız bir ara katmanla alınır; Gemini çağrısı Supabase fonksiyonu üzerinden yapılır.

## 6. Ekranlar

1. **Planla:** nereden (varsayılan: konumum), nereye, araç, şarj yüzdesi, varışta minimum yüzde.
2. **Plan:** En hızlı / En ucuz / En az mola; duraklar, varış-ayrılış yüzdesi, süre, ücret, yedek istasyon.
3. **İstasyon detayı:** güç, soket, fiyat, doluluk (veri varsa), imkânlar, yorumlar, "çalışıyor/arızalı/sıra var".
4. **Yolculuk:** sıradaki durak, harici navigasyona aktar, planı yeniden hesapla.
5. **Profil:** araçlarım, kayıtlı rotalar, yorumlarım, izinler, hesabı sil.

Planlama üyeliksiz çalışır; yorum ve bildirim için üyelik gerekir.

## 7. Hesap motoru

- Rota parçalara ayrılır; tüketim = araç temel tüketimi, hız, yükseklik farkı, sıcaklık/klima ve yük ile hesaplanır.
- Şarj süresi aracın şarj eğrisi ile istasyon gücünün küçüğüne göre hesaplanır.
- Güvenlik payı (benim kararım): doğrulanmamış (beta) araçlarda şarj duraklarına varışta en az %20, doğrulananlarda %15; son varışta kullanıcı seçer, alt sınır %10.
- Yedek istasyon (benim kararım): asıl durağa güvenlik payıyla varıldığında yedeğe en az %5 ile ulaşılabilmeli. Yedek yoksa plan açık bir uyarıyla gösterilir.
- Uygulama yolda kalmama garantisi vermez; riski azaltır. Arızalı istasyon, sert rüzgâr, yoğun yağış gibi durumlar için bu açıkça belirtilir.
- Araç tüketim ve şarj eğrisi verisi açık kaynaklardan alınır, kaynağı tutulur; gerçek yolda doğrulanmamış araçlar "tahmini" etiketi taşır (benim kararım).
- Uygun plan yoksa uydurma plan üretilmez; neden ve öneri (daha yüksek çıkış şarjı, farklı rota) gösterilir.
- Yapay zekâ hiçbir sayıyı hesaplamaz veya değiştirmez. Gemini'ye kişisel veri ve tam konum gönderilmez. Gemini yoksa plan yine çalışır.

## 8. Gelir modeli

**Aşama A (yayında):** AdMob. Plan ve istasyon listesinde yerel/banner reklam; planlar arasında seyrek tam ekran reklam. Yolculuk başlatıldıktan bitirilene kadar hiçbir ekranda reklam gösterilmez.

**Yolculuk ekranı (benim kararım):** ilk sürümde güncel şarj yüzdesi elle girilir ve yeniden hesaplama istekle yapılır; arka plan takibi ve anlık bildirim (push) yok. Dokümandaki "arıza bildirimi" kullanıcının istasyon için gönderdiği rapordur.

**İşletme (benim kararım):** moderasyonu ilk dönemde uygulama sahibi veritabanı panelinden yapar; arıza raporları 24 saat sonra düşer. Gemini özellikleri gecikirse ilk sürümden çıkarılabilir.

**Aşama B (kullanıcı kitlesi oluşunca):** sağlayıcılarla doğrudan anlaşma — "Sponsorlu" etiketli istasyon kartı, kampanya/indirim duyurusu, işletme yakınındaki mola teklifleri. Sponsorluk yalnız gösterimi etkiler; plan sıralamasını ve güvenlik kurallarını etkilemez.

**Şimdiden hazırlık:** kişisel veri içermeyen toplu ölçümler (istasyon görüntülenme, plana girme, navigasyona aktarma). Sağlayıcıya satışta kanıt bunlardır.

İleride seçenek: reklamsız ücretli sürüm.

## 9. Hata durumları

- İstasyon verisi eski veya alınamıyor: son güncelleme zamanı gösterilir, uyarı verilir.
- İnternet yok: son hesaplanan plan cihazda açılır.
- Konum izni yok: başlangıç elle girilir.

## 10. Test

- Hesap motoru birim testleri (düz yol, yokuş, kış, ulaşılamaz rota).
- Test aracı yok (benim kararım): tahminler yayından önce yayımlanmış gerçek menzil testleriyle karşılaştırılır; uygulama "beta" etiketiyle ve %20 payla çıkar.
- Yayından sonra sürücüler isteğe bağlı olarak varış şarj yüzdesini girer. Bir araç için farklı rotalardan yeterli kayıt birikip gerçek tüketim tahmini %10'dan fazla aşmıyorsa araç "doğrulandı" sayılır; aşıyorsa katsayısı düzeltilir. Eşik kayıt sayısı planlamada belirlenir.

## 11. Aşamalar

0. Veri doğrulama. Geçme şartı (benim kararım): istasyon konumu, güç ve soket tipi alınabiliyor ve reklam gelirli uygulamada kullanıma izin var (şart veya yazılı onay). Fiyat ve doluluk yoksa "En ucuz" ve doluluk gösterimi ertelenir. **Olumsuzsa** sağlayıcılarla anlaşma veya açık veri kaynağı değerlendirilir; 2. aşamaya geçilmez.
1. Araç kataloğu ve hesap motoru (0 ile paralel yürür).
2. Mobil ekranlar ve harita.
3. Üyelik, yorum, bildirim, moderasyon.
4. Gemini özellikleri, reklam, izinler.
5. Gönüllü sürücülerle beta testi (TestFlight / Google kapalı test) ve mağaza yayını. Hedef tarih yok.

## 12. Uygulayıcıya bırakılanlar

Görsel tasarım, kütüphane seçimleri, veri şeması ayrıntıları, ilk araç listesi (Türkiye'de yaygın modeller).
