import type { Station } from '@e-rota/engine';
import type { JourneyOption, LatLon } from '@e-rota/route';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';
import { Body, Button, Card, Chip, Label, PlanDisclaimer, Screen, Title, Warn } from '../components/ui';
import { formatDuration, formatKm, formatSoc } from '../format';
import type { SavedPlan } from '../storage';
import { colors, radius, space } from '../theme';
import type { Place } from './PlanScreen';
import { openNavigation } from './StationScreen';

/** Elle girilen şarj yüzdesini okur; 1–100 dışı ya da sayı değilse null. */
export function parseSocInput(text: string): number | null {
  const t = text.trim().replace('%', '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= 100 ? n : null;
}

export function TripScreen({
  plan,
  selected,
  busy,
  error,
  locate,
  onStation,
  onReplan,
  onNewPlan,
}: {
  plan: SavedPlan | null;
  selected: JourneyOption['key'];
  busy: boolean;
  error: string | null;
  locate: () => Promise<LatLon | null>;
  onStation: (st: Station) => void;
  onReplan: (from: Place, startSoc: number) => void;
  onNewPlan: () => void;
}) {
  const [socText, setSocText] = useState('');
  const [where, setWhere] = useState<Place | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const option = plan?.options.find((o) => o.key === selected) ?? plan?.options[0];
  if (!plan || !option || !option.result.ok || plan.sample) {
    return (
      <Screen>
        <Card>
          <Title>Aktif yolculuk yok</Title>
          <Body muted>
            {plan?.sample
              ? 'Örnek güzergâh (deneme) ile yolculuk başlatılamaz.'
              : 'Yolculuk için önce geçerli bir plan yapın.'}
          </Body>
          <Button title="Plan yap" onPress={onNewPlan} />
        </Card>
      </Screen>
    );
  }

  const result = option.result;
  const next = result.stops[0];
  const soc = parseSocInput(socText);

  const navigate = async (lat: number, lon: number) => {
    setNote(null);
    if (!(await openNavigation(lat, lon))) setNote('Navigasyon uygulaması açılamadı.');
  };

  const useMyLocation = async () => {
    setNote(null);
    const p = await locate();
    if (p) setWhere({ name: 'Konumum', point: p });
    else setNote('Konum izni yok ya da konum alınamadı. Bulunduğunuz yeri aşağıdan seçin.');
  };

  return (
    <Screen>
      <Card tone="hero">
        <Label>Sıradaki durak</Label>
        {next ? (
          <>
            <Title>{next.station.name}</Title>
            <Body>
              {formatKm(next.atKm)} · tahmini varış {formatSoc(next.arriveSoc)} · şarj ~{formatDuration(next.chargeMin)} →{' '}
              {formatSoc(next.departSoc)}
            </Body>
            {next.backup ? <Body muted>Yedek: {next.backup.name}</Body> : <Warn>Bu durak için yedek istasyon yok.</Warn>}
            <Button title="Navigasyonda aç" onPress={() => void navigate(next.station.lat, next.station.lon)} />
            <Button kind="ghost" title="İstasyon ayrıntıları" onPress={() => onStation(next.station)} />
          </>
        ) : (
          <>
            <Title>{plan.toName}</Title>
            <Body>Mola gerekmiyor · tahmini varış {formatSoc(result.arrivalSoc)}</Body>
            <Button title="Navigasyonda aç" onPress={() => void navigate(plan.to.lat, plan.to.lon)} />
          </>
        )}
        {note && <Body muted>{note}</Body>}
      </Card>

      <Card>
        <Title>Şarjım farklı mı?</Title>
        <Body muted>Aracınızın gösterdiği şarjı ve bulunduğunuz yeri girin; plan buradan yeniden hesaplanır.</Body>
        <Label>Şu anki şarj (%)</Label>
        <TextInput
          value={socText}
          onChangeText={setSocText}
          keyboardType="number-pad"
          placeholder="ör. 42"
          placeholderTextColor={colors.muted}
          style={s.input}
          accessibilityLabel="Şu anki şarj yüzdesi"
          maxLength={4}
        />
        {socText.trim() !== '' && soc === null && <Body muted>1 ile 100 arasında bir sayı girin.</Body>}
        <Label>Neredesiniz?</Label>
        <View style={s.chips}>
          <Chip label="◎ Konumum" on={where?.name === 'Konumum'} onPress={() => void useMyLocation()} />
          <Chip label={`Başlangıç (${plan.fromName})`} on={where?.name === plan.fromName} onPress={() => setWhere({ name: plan.fromName, point: plan.from })} />
          {result.stops.map((st, i) => (
            <Chip
              key={`${st.station.id}-${i}`}
              label={`${i + 1}. durak: ${st.station.name}`}
              on={where?.name === st.station.name}
              onPress={() => setWhere({ name: st.station.name, point: { lat: st.station.lat, lon: st.station.lon } })}
            />
          ))}
        </View>
        {error && <Warn>{error}</Warn>}
        {busy ? (
          <ActivityIndicator color={colors.cyan} />
        ) : (
          <Button title="Yeniden hesapla" disabled={soc === null || !where} onPress={() => soc !== null && where && onReplan(where, soc)} />
        )}
      </Card>

      <PlanDisclaimer estimated={!plan.vehicleVerified} />
    </Screen>
  );
}

const s = StyleSheet.create({
  input: {
    backgroundColor: colors.input,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.input,
    color: colors.text,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 16,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
