import { describe, expect, it } from 'vitest';
import { releaseBlockers } from '../scripts/release-check.mjs';

const okEnv = {
  EXPO_PUBLIC_ROUTER_URL: 'https://rota.example.org',
  EROTA_BUNDLE_ID_CONFIRMED: '1',
  EROTA_DATA_APPROVED: '1',
};
const appJson = { expo: { ios: { bundleIdentifier: 'com.erota.app' }, android: { package: 'com.erota.app' } } };

describe('releaseBlockers', () => {
  it('hepsi tamam → boş liste', () => expect(releaseBlockers(okEnv, appJson)).toEqual([]));
  it('rota adresi yoksa engel', () => {
    const r = releaseBlockers({ ...okEnv, EXPO_PUBLIC_ROUTER_URL: undefined }, appJson);
    expect(r).toHaveLength(1);
    expect(r[0]).toContain('EXPO_PUBLIC_ROUTER_URL');
  });
  it('boş rota adresi engel', () => {
    expect(releaseBlockers({ ...okEnv, EXPO_PUBLIC_ROUTER_URL: '  ' }, appJson)).toHaveLength(1);
  });
  it('https olmayan adres engel', () => {
    const r = releaseBlockers({ ...okEnv, EXPO_PUBLIC_ROUTER_URL: 'http://rota.example.org' }, appJson);
    expect(r).toHaveLength(1);
    expect(r[0]).toContain('https');
  });
  it('yer tutucu paket kimliği onaysızsa engel', () => {
    const r = releaseBlockers({ ...okEnv, EROTA_BUNDLE_ID_CONFIRMED: undefined }, appJson);
    expect(r).toHaveLength(1);
    expect(r[0]).toContain('EROTA_BUNDLE_ID_CONFIRMED');
  });
  it('veri izni onayı yoksa engel', () => {
    const r = releaseBlockers({ ...okEnv, EROTA_DATA_APPROVED: undefined }, appJson);
    expect(r).toHaveLength(1);
    expect(r[0]).toContain('EROTA_DATA_APPROVED');
  });
  it('hiçbiri yoksa üç engel', () => expect(releaseBlockers({}, appJson)).toHaveLength(3));
});
