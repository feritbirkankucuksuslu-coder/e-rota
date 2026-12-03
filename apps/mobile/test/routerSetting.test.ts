import { describe, it, expect } from 'vitest';
import { loadRouterUrl, parseRouterUrl, saveRouterUrl, ROUTER_URL_KEY } from '../src/routerSetting.js';

function memStore(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: async (k: string) => m.get(k) ?? null,
    setItem: async (k: string, v: string) => void m.set(k, v),
    removeItem: async (k: string) => void m.delete(k),
    m,
  };
}

describe('rota servisi adresi', () => {
  it('https adresi kabul edilir, sondaki / atılır', () => {
    expect(parseRouterUrl('  https://rota.example.org/ ')).toEqual({ ok: true, url: 'https://rota.example.org' });
  });
  it('boş giriş adresi temizler', () => {
    expect(parseRouterUrl('   ')).toEqual({ ok: true, url: '' });
  });
  it('http, şemasız ve bozuk adres reddedilir', () => {
    expect(parseRouterUrl('http://rota.example.org').ok).toBe(false);
    expect(parseRouterUrl('rota.example.org').ok).toBe(false);
    expect(parseRouterUrl('https://').ok).toBe(false);
    expect(parseRouterUrl('https://a b.org').ok).toBe(false);
  });
  it('kayıtlı adres ortam değişkeninin önüne geçer; kayıt yoksa ortam değeri', async () => {
    expect(await loadRouterUrl(memStore({ [ROUTER_URL_KEY]: 'https://a.org' }), 'https://env.org')).toBe('https://a.org');
    expect(await loadRouterUrl(memStore(), 'https://env.org')).toBe('https://env.org');
  });
  it('kayıtlı bozuk adres yok sayılır', async () => {
    expect(await loadRouterUrl(memStore({ [ROUTER_URL_KEY]: 'http://x' }), '')).toBe('');
  });
  it('boş kayıt anahtarı siler', async () => {
    const s = memStore({ [ROUTER_URL_KEY]: 'https://a.org' });
    await saveRouterUrl(s, '');
    expect(s.m.has(ROUTER_URL_KEY)).toBe(false);
    await saveRouterUrl(s, 'https://b.org');
    expect(s.m.get(ROUTER_URL_KEY)).toBe('https://b.org');
  });
});
