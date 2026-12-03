# Veri beyanı (taslak)

Mağaza formlarını doldururken kullanın. Gerçek uygulama davranışı değişirse (analiz, reklam, hesap eklenirse) bu beyanı güncelleyin.

## Google Play: Veri güvenliği

- Veri toplanıyor mu veya paylaşılıyor mu: **Hayır** (konum yalnızca cihazda işlenir, geliştirici tarafından toplanmaz).
  - Rota servisine giden koordinatlar için Play'in "kısa süreli işleme" ayrımını kontrol edin; rota servisi sizin tarafınızdan işletilmiyorsa ve kimlikle ilişkilendirilmiyorsa dahi, sağlayıcıyı seçtikten sonra formu yeniden değerlendirin. [Karar sizin.]
- Veri aktarımı şifreli (https): Evet.
- Veri silme talebi: Gerekmez, hesap yoktur.
- Reklam içeriyor mu: **Hayır**.
- Uygulama içi satın alma: Hayır.

## Apple: App Privacy ("Gizlilik Beslemeleri")

- İzleme (tracking): **Yok**.
- Seçenek: "Veri Toplanmıyor" (Data Not Collected). Rota servisi üçüncü taraf olarak koordinat alıyorsa ve sağlayıcı bunu kendi amaçları için saklıyorsa Apple'ın tanımına göre yeniden değerlendirin.
- Konum izni açıklaması (Info.plist): "e-rota, yolculuğun başlangıç noktasını belirlemek için konumunuzu yalnız siz istediğinizde kullanır."
- Şifreleme: yalnızca standart https. Dışa aktarım uyumluluğu sorusunda muafiyet kapsamını kendiniz doğrulayın.

## İzinler

- Android: ACCESS_COARSE_LOCATION, ACCESS_FINE_LOCATION (yalnız ön planda).
- iOS: NSLocationWhenInUseUsageDescription (yalnız kullanımdayken).
- Arka plan konumu: kullanılmaz.

## Üçüncü taraflar

OpenFreeMap (harita karoları), yapılandırılmış rota servisi, AWS Terrain Tiles (yükseklik). İstasyon verisi uygulamaya gömülüdür (EPDK Şarj@TR kamuya açık verisi), ağdan çekilmez. Reklam, analiz ve çökme raporlama SDK'sı yoktur.
