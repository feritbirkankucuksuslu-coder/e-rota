# e-rota Gizlilik Politikası

Son güncelleme: 4 Aralık 2026

**Sorumlu:** e-rota geliştiricisi. İletişim: https://github.com/feritbirkankucuksuslu-coder/e-rota/issues

## Kısaca

- Hesap yoktur. Kişisel bilgi vermeniz istenmez.
- Analiz, izleme ya da reklam aracı yoktur.
- Konumunuz cihazınızda işlenir. Yalnız rota hesaplamak için başlangıç ve varış koordinatları rota sunucumuza gider; saklanmaz.

## Konum

e-rota, başlangıç noktanızı belirlemek için konum iznini yalnızca uygulama açıkken ve siz istediğinizde kullanır. Konum cihazınızda işlenir. Konum geçmişi tutulmaz. Rota hesaplamak için yalnız noktaların koordinatları rota sunucusuna gönderilir (aşağıya bakın). İzni istediğiniz zaman cihaz ayarlarından kapatabilirsiniz; bu durumda başlangıç noktasını elle seçebilirsiniz.

## Ağ istekleri

Rota hesaplamak için uygulama, planınızdaki noktaların koordinatlarını yapılandırılmış rota servisine ve yükseklik servisine gönderir. Bu istekler yalnızca güzergâhı hesaplamak içindir; bir kimlikle ilişkilendirilmez. Rota servisi, e-rota tarafından işletilen bir Valhalla sunucusudur (Oracle Cloud, Londra; adres 84-8-158-16.sslip.io). İstekler kalıcı olarak saklanmaz ve kimseyle paylaşılmaz; sunucu yazılımı arıza gidermek için kısa süreli teknik günlük tutabilir. Sunucu ağ düzeyinde IP adresinizi görebilir; bunu toplamayız ya da saklamayız.

Yükseklik verisi, AWS Açık Veri programındaki Terrain Tiles (s3.amazonaws.com/elevation-tiles-prod) karolarından alınır; bu isteklerde yalnızca karo konumu gider.

Şarj istasyonu listesi uygulamanın içinde gelir (EPDK Şarj@TR kamuya açık verisi); istasyonları göstermek için ağ isteği yapılmaz.

Harita karoları OpenFreeMap'ten indirilir (harita görüntülemek için gereken istekler, IP adresi dahil, OpenFreeMap'e ulaşır). Harita verisi © OpenStreetMap katkıcıları, Açık Veri Lisansı (ODbL) altındadır.

## Cihazda saklanan veriler

Araç ayarlarınız ve son planınız yalnızca cihazınızın yerel depolamasında tutulur. Uygulamayı silince bu veriler de silinir.

## Çocuklar

Uygulama kişisel veri toplamadığı için çocuklardan veri toplamaz.

## Değişiklikler ve iletişim

Bu politika değişirse bu sayfada yeni tarihle yayımlanır. Sorularınız için: https://github.com/feritbirkankucuksuslu-coder/e-rota/issues
