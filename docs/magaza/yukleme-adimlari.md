# Mağazaya yükleme adımları (sizin yapacağınız işler)

Bu adımların hepsi hesap, ücret, imza ve kabul gerektirir; hiçbiri otomatik yapılmadı. Her adımı kendiniz yapın.

## 0. Sürüm kapısı

`npm run release:check -w e-rota-mobile` komutu engelleri listeler (rota adresi, paket kimliği, veri izni). Çıkış kodu 0 olmadan yüklemeyin.

## 1. Hesaplar (ücret ve sözleşme)

1. Apple Developer Program üyeliği (yıllık ücretli; Apple sözleşmesini siz kabul edersiniz).
2. Google Play Console geliştirici hesabı (tek seferlik ücret; kimlik doğrulama ve sözleşme size aittir).
3. Expo hesabı (EAS için; ücretsiz katman yeterli olabilir).

## 2. Paket kimliği

`apps/mobile/app.json` içindeki `com.erota.app` yer tutucudur. Sahip olduğunuz kimliği iOS `bundleIdentifier` ve Android `package` alanlarına yazın (mağazaya yüklendikten sonra değiştirilemez). Onayladıktan sonra ya da değiştirince `EROTA_BUNDLE_ID_CONFIRMED=1` verin.

## 3. Rota sağlayıcısı

Üretimde kullanılacak rota ve yükseklik servisini seçin (koşullarını, kullanım sınırlarını ve ücretini kontrol edin). Adresi `https` olarak `EXPO_PUBLIC_ROUTER_URL` ortam değişkenine verin; yönetilen bir değer olarak EAS ortamında tutun, depoya yazmayın. Sağlayıcıyı gizlilik politikasına ve veri beyanına işleyin.

## 4. Veri izni

İstasyon verisi için `docs/izin-basvurusu.md` metinleriyle başvurun. İzin ve kullanım şartları netleşmeden yayınlamayın; sonra `EROTA_DATA_APPROVED=1` verin.

## 5. EAS

1. `eas login` (kendi Expo hesabınızla).
2. `eas init` ile projeyi bağlayın (proje kimliği `app.json`'a eklenir).
3. Deneme APK: `eas build --profile preview --platform android`.
4. Mağaza derlemesi: `eas build --profile production`.

## 6. İmzalama

Android yükleme anahtarını ve iOS dağıtım sertifikasını EAS yönetsin ya da kendiniz sağlayın. Anahtarları depoya koymayın, yedeğini güvenli yerde tutun.

## 7. Mağaza girişi

1. Metinler: `magaza-metni.md`. Gizlilik politikasını herkese açık bir adreste yayımlayın ve adresini forma yazın.
2. Veri formları: `veri-beyani.md`.
3. Ekran görüntüleri, telif ve içerik derecelendirme anketini doldurun.
4. Önce iç/kapalı test (Play) ve TestFlight, sonra incelemeye gönderim: `eas submit` ya da konsoldan elle.
5. Harita atıfı (© OpenStreetMap katkıcıları) uygulamada görünür kalsın.
