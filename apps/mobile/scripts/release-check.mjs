import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Kullanıcının onayladığı kalıcı paket kimliği (docs/kararlar.md madde 38). */
const BUNDLE_ID = 'com.erota.app';

/** Mağazaya göndermeden önce çözülmesi gereken engelleri Türkçe döndürür. */
export function releaseBlockers(env, appJson) {
  const blockers = [];
  const url = (env.EXPO_PUBLIC_ROUTER_URL ?? '').trim();
  if (!url) {
    blockers.push('EXPO_PUBLIC_ROUTER_URL ayarlı değil: rota servisi adresi olmadan gerçek güzergâh hesaplanamaz.');
  } else if (!/^https:\/\//i.test(url)) {
    blockers.push('EXPO_PUBLIC_ROUTER_URL https ile başlamalı: şifrelenmemiş rota servisi adresi kabul edilmez.');
  }
  const expo = appJson?.expo ?? {};
  const ids = [expo.ios?.bundleIdentifier, expo.android?.package];
  if (ids.some((id) => id !== BUNDLE_ID)) {
    blockers.push(`Paket kimliği onaylı kimlikten farklı: iOS ve Android ikisi de ${BUNDLE_ID} olmalı (mağazaya yüklendikten sonra değiştirilemez).`);
  }
  if (!env.EROTA_DATA_APPROVED) {
    blockers.push('Veri izni/yeterliliği onaylanmadı: onaydan sonra EROTA_DATA_APPROVED=1 verin (EPDK Şarj@TR kaynağı, docs/kararlar.md madde 36).');
  }
  return blockers;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const appJson = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
  const blockers = releaseBlockers(process.env, appJson);
  if (blockers.length) {
    console.error('Sürüm engelleri:');
    for (const b of blockers) console.error(` - ${b}`);
    process.exit(1);
  }
  console.log('Sürüm kapısı: engel yok.');
}
