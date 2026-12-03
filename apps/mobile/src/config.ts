import type { LatLon, Router } from '@e-rota/route';
import { cumulativeKm } from '@e-rota/route';

/**
 * Rota servisi adresi yalnız EXPO_PUBLIC_ROUTER_URL ortam değişkeninden gelir.
 * Varsayılan boştur; koda gömülü (demo) sunucu yoktur.
 */
export const config = {
  routerUrl: process.env.EXPO_PUBLIC_ROUTER_URL ?? '',
};

export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
export const OSM_ATTRIBUTION = '© OpenStreetMap contributors (ODbL)';

/**
 * "Örnek güzergâh (deneme)": rota servisi ayarlı değilken uygulamayı denemek için
 * İstanbul → Ankara arasında elle çizilmiş YAKLAŞIK bir çizgi. Gerçek yol değildir.
 * İstasyonlar gerçek veri dosyasından, yükseklik gerçek karolardan gelir.
 */
export const SAMPLE_ROUTE: { fromName: string; toName: string; line: LatLon[] } = {
  fromName: 'İstanbul',
  toName: 'Ankara',
  line: [
    [40.992, 29.127], [40.802, 29.431], [40.766, 29.94], [40.757, 30.378], [40.838, 31.163],
    [40.735, 31.606], [40.8, 32.197], [40.47, 32.65], [40.205, 32.682], [39.933, 32.86],
  ].map(([lat, lon]) => ({ lat: lat!, lon: lon! })),
};

/** Örnek güzergâh için sabit çizgi döndüren yönlendirici (ağ kullanmaz). */
export function sampleRouter(): Router {
  return {
    async route() {
      const line = SAMPLE_ROUTE.line;
      const cum = cumulativeKm(line);
      return { line, distanceKm: cum[cum.length - 1]!, speeds: [] };
    },
  };
}
