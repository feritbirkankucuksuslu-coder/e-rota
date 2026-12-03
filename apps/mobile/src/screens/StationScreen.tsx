import type { Station } from '@e-rota/engine';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { Body, Button, Card, Label, Pill, Screen, Title, Warn } from '../components/ui';
import { formatDate, isDataStale, navigationUrl } from '../format';
import { space } from '../theme';

const SOURCE_LABEL: Record<Station['source'], string> = {
  osm: 'OpenStreetMap katkıcıları (ODbL)',
  epdk: 'EPDK Şarj@TR (kamuya açık veri)',
  ocm: 'Open Charge Map',
};

export function platformKey(): 'ios' | 'android' | 'web' {
  return Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';
}

/** Harici navigasyonu açar; açılamazsa false döner (hata fırlatmaz). */
export async function openNavigation(lat: number, lon: number): Promise<boolean> {
  try {
    await Linking.openURL(navigationUrl(lat, lon, platformKey()));
    return true;
  } catch {
    return false;
  }
}

export function StationScreen({ station, onBack }: { station: Station; onBack: () => void }) {
  const stale = isDataStale(station.updatedAt);
  return (
    <Screen>
      <Card tone="hero">
        <Title>{station.name}</Title>
        {station.operator && station.operator !== station.name && <Body muted>{station.operator}</Body>}
        <View style={s.row}>
          <Pill tone="cyan">{station.powerKw ? `${station.powerKw} kW` : 'GÜÇ BİLİNMİYOR'}</Pill>
          {station.connectors.map((c) => (
            <Pill key={c} tone="cyan">
              {c}
            </Pill>
          ))}
          {station.connectors.length === 0 && <Pill>SOKET BİLİNMİYOR</Pill>}
        </View>
      </Card>

      <Card>
        <Label value={SOURCE_LABEL[station.source]}>Kaynak</Label>
        <Label value={formatDate(station.updatedAt)}>Veri tarihi</Label>
        <Label value="yok">Fiyat / doluluk verisi</Label>
        <Body muted>
          {station.lat.toFixed(5)}, {station.lon.toFixed(5)}
        </Body>
        {!station.powerKw && (
          <Body muted>Gücü bilinmeyen istasyonda şarj süresi düşük güç varsayımıyla tahmin edilir.</Body>
        )}
      </Card>

      {stale && <Warn>Bu istasyonun verisi 90 günden eski. Bilgiler değişmiş olabilir.</Warn>}
      <Warn>
        İstasyon arızalı, dolu ya da kapalı olabilir; fiyat ve doluluk bilgisi gösterilmez. Gitmeden önce işletmecinin
        uygulamasından kontrol edin ve yedek istasyonu aklınızda tutun.
      </Warn>

      <Button title="Navigasyonda aç" onPress={() => void openNavigation(station.lat, station.lon)} />
      <Button kind="ghost" title="Geri" onPress={onBack} />
    </Screen>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginTop: space.s },
});
