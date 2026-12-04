/** Ekranda gösterilen sayı biçimleri. Hepsi saf; React Native'e bağlı değil. */

const ok = (x: number): boolean => typeof x === 'number' && Number.isFinite(x);

/** Dakikayı "4 sa 24 dk" biçimine çevirir; küsuratı yukarı yuvarlar (iyimser göstermemek için). */
export function formatDuration(min: number): string {
  if (!ok(min) || min < 0) return '—';
  const total = Math.ceil(min - 1e-9);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} dk`;
  return m === 0 ? `${h} sa` : `${h} sa ${m} dk`;
}

/** Şarj yüzdesi; aşağı yuvarlar (gerçekte olandan fazla göstermemek için). */
export function formatSoc(x: number): string {
  if (!ok(x)) return '—';
  return `%${Math.floor(x + 1e-9)}`;
}

export function formatKm(km: number): string {
  if (!ok(km)) return '—';
  return `${Math.round(km)} km`;
}

export function formatDate(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return 'bilinmiyor';
  const d = new Date(t);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
}

/** Harici navigasyon uygulamasında hedefe yol tarifi açan adres. */
export function navigationUrl(lat: number, lon: number, platform: 'ios' | 'android' | 'web'): string {
  const ll = `${Number(lat.toFixed(6))},${Number(lon.toFixed(6))}`;
  if (platform === 'ios') return `https://maps.apple.com/?daddr=${ll}&dirflg=d`;
  if (platform === 'android') return `geo:0,0?q=${ll}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${ll}&travelmode=driving`;
}

const DAY_MS = 86_400_000;
export const STALE_AFTER_DAYS = 90;

export function dataAgeDays(iso: string, now: Date = new Date()): number {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return Number.POSITIVE_INFINITY;
  return Math.floor((now.getTime() - t) / DAY_MS);
}

/** Veri 90 günden eskiyse (veya tarihi okunamıyorsa) true. */
export function isDataStale(iso: string, now: Date = new Date()): boolean {
  return dataAgeDays(iso, now) > STALE_AFTER_DAYS;
}
