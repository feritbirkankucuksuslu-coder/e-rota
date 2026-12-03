import type { Vehicle } from '@e-rota/engine';
import { useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, TextInput, View } from 'react-native';
import { Body, Button, Card, Chip, Label, Pill, Screen, Title, Warn } from '../components/ui';
import { OSM_ATTRIBUTION } from '../config';
import { dataAgeDays, formatDate, isDataStale } from '../format';
import { parseRouterUrl } from '../routerSetting';
import { colors, radius, space } from '../theme';

function Link({ url, children }: { url: string; children: string }) {
  return (
    <Text accessibilityRole="link" style={s.link} onPress={() => void Linking.openURL(url).catch(() => undefined)}>
      {children}
    </Text>
  );
}

export function ProfileScreen({
  vehicles,
  vehicleId,
  onVehicle,
  stationCount,
  stationsFetchedAt,
  routerReady,
  routerUrl,
  onRouterUrl,
}: {
  vehicles: Vehicle[];
  vehicleId: string;
  onVehicle: (id: string) => void;
  stationCount: number;
  stationsFetchedAt: string;
  routerReady: boolean;
  routerUrl: string;
  onRouterUrl: (url: string) => void;
}) {
  const vehicle = vehicles.find((v) => v.id === vehicleId) ?? vehicles[0];
  const stale = isDataStale(stationsFetchedAt);
  const age = dataAgeDays(stationsFetchedAt);
  const [urlText, setUrlText] = useState(routerUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  useEffect(() => setUrlText(routerUrl), [routerUrl]);
  const saveUrl = () => {
    const p = parseRouterUrl(urlText);
    if (!p.ok) {
      setUrlError(p.error);
      return;
    }
    setUrlError(null);
    setUrlText(p.url);
    onRouterUrl(p.url);
  };

  return (
    <Screen>
      <Card>
        <Title>Aracım</Title>
        <View style={s.chips}>
          {vehicles.map((v) => (
            <Chip key={v.id} label={v.name} on={v.id === vehicle?.id} onPress={() => onVehicle(v.id)} />
          ))}
        </View>
        {vehicle && (
          <>
            <Label value={`${vehicle.usableKwh} kWh`}>Kullanılabilir batarya</Label>
            <Label value={`${vehicle.whPerKm90} Wh/km`}>Tüketim (90 km/sa)</Label>
            <Label value={`${vehicle.maxDcKw} kW`}>En yüksek DC şarj</Label>
            <Label value={vehicle.connectors.join(', ')}>Soket</Label>
            <View style={s.row}>
              {vehicle.verified ? <Pill tone="cyan">DOĞRULANMIŞ</Pill> : <Pill>TAHMİNİ</Pill>}
            </View>
            <Body muted>
              Kaynak: <Link url={vehicle.source}>{vehicle.source}</Link>
            </Body>
            <Body muted>
              İstasyona varışta en az %{vehicle.verified ? 15 : 20}, varış noktasında en az %10 şarj payı bırakılır.
            </Body>
          </>
        )}
      </Card>

      <Card>
        <Title>Veri</Title>
        <Label value={formatDate(stationsFetchedAt)}>İstasyon verisi tarihi</Label>
        <Label value={String(stationCount)}>İstasyon sayısı</Label>
        <Label value={routerReady ? 'ayarlı' : 'ayarlı değil (örnek rota)'}>Rota servisi</Label>
        <Body muted>
          Gerçek rota için bir Valhalla sunucusunun https adresini girin. Boş bırakılırsa yalnız örnek rota gösterilir.
        </Body>
        <TextInput
          value={urlText}
          onChangeText={(v) => {
            setUrlText(v);
            setUrlError(null);
          }}
          placeholder="https://rota.ornek.org"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          style={s.input}
          accessibilityLabel="Rota servisi adresi"
        />
        {urlError && <Warn>{urlError}</Warn>}
        <View style={s.row}>
          <Button title="Kaydet" onPress={saveUrl} disabled={urlText.trim() === routerUrl} />
        </View>
        {stale && (
          <Warn>
            İstasyon verisi {Number.isFinite(age) ? `${age} gün` : 'tarihi okunamadığı için'} eski. Yeni istasyonlar
            eksik, kapanmış istasyonlar listede olabilir. Uygulamayı güncelleyin.
          </Warn>
        )}
      </Card>

      <Card>
        <Title>Atıflar</Title>
        <Body>
          Harita verisi: {OSM_ATTRIBUTION} —{' '}
          <Link url="https://www.openstreetmap.org/copyright">openstreetmap.org/copyright</Link>
        </Body>
        <Body>
          İstasyon verisi: EPDK Şarj@TR (kamuya açık veri) —{' '}
          <Link url="https://apigateway.epdk.gov.tr/sarjIstasyonlari">apigateway.epdk.gov.tr/sarjIstasyonlari</Link>
        </Body>
        <Body>
          Harita karoları: <Link url="https://openfreemap.org">OpenFreeMap</Link>
        </Body>
        <Body>
          Yükseklik: Terrain Tiles (AWS Open Data; SRTM, GMTED, ETOPO1 vb. kaynaklardan) —{' '}
          <Link url="https://registry.opendata.aws/terrain-tiles/">registry.opendata.aws/terrain-tiles</Link>
        </Body>
        <Body>Araç değerleri: her aracın yanında gösterilen kaynaktan.</Body>
      </Card>

      <Card>
        <Title>Uyarılar</Title>
        <Body muted>
          e-rota beta sürümdür ve tüm sonuçlar tahminidir. Rüzgâr, yağış, trafik ve sürüş tarzı hesaba katılmaz.
          İstasyonlar arızalı, dolu ya da kapalı olabilir; fiyat ve doluluk gösterilmez. Yolda aracınızın gösterdiği şarjı
          esas alın, gerekirse Yolculuk sekmesinden yeniden hesaplayın. Uzun yolda yaklaşık her 2 saatte mola verin.
        </Body>
        <Body muted>Uygulama hesap, reklam ya da izleme kullanmaz; plan yalnız bu cihazda saklanır.</Body>
      </Card>
    </Screen>
  );
}

const s = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginTop: space.s },
  row: { flexDirection: 'row', gap: space.s, marginTop: space.s },
  link: { color: colors.cyan, textDecorationLine: 'underline' },
  input: {
    backgroundColor: colors.input,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.input,
    color: colors.text,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 16,
    marginTop: space.s,
  },
});
