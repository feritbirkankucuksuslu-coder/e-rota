/** Rota servisi adresinin uygulama içinden ayarlanması (yalnız https). */
export const ROUTER_URL_KEY = 'e-rota/router-url';

export type KV = {
  getItem(k: string): Promise<string | null>;
  setItem(k: string, v: string): Promise<void>;
  removeItem(k: string): Promise<void>;
};

export type ParsedUrl = { ok: true; url: string } | { ok: false; error: string };

export function parseRouterUrl(raw: string): ParsedUrl {
  const t = raw.trim();
  if (t === '') return { ok: true, url: '' };
  const m = /^https:\/\/([^\s/?#]+)(\/[^\s?#]*)?$/i.exec(t);
  if (!m) return { ok: false, error: 'Adres https:// ile başlamalı ve boşluk içermemeli.' };
  return { ok: true, url: t.replace(/\/+$/, '') };
}

export async function loadRouterUrl(store: KV, envUrl: string): Promise<string> {
  try {
    const saved = await store.getItem(ROUTER_URL_KEY);
    if (saved !== null) {
      const p = parseRouterUrl(saved);
      if (p.ok && p.url !== '') return p.url;
    }
  } catch {
    // depolama okunamazsa ortam değerine düş
  }
  const env = parseRouterUrl(envUrl);
  return env.ok ? env.url : '';
}

export async function saveRouterUrl(store: KV, url: string): Promise<void> {
  if (url === '') await store.removeItem(ROUTER_URL_KEY);
  else await store.setItem(ROUTER_URL_KEY, url);
}
