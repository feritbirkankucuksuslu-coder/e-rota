import type { Station, Stop } from '@e-rota/engine';
import type { JourneyOption } from '@e-rota/route';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RouteMap } from '../components/RouteMap';
import { Body, Button, Card, Label, PlanDisclaimer, Pill, Screen, Segmented, Title, Warn } from '../components/ui';
import { formatDuration, formatKm, formatSoc } from '../format';
import type { SavedPlan } from '../storage';
import { colors, space } from '../theme';

type Key = JourneyOption['key'];

const OPTION_LABEL: Record<Key, string> = { fastest: 'En hızlı', fewest: 'En az mola' };

/** Planlayıcının "plan yok" nedenini Türkçe açıklar. */
export function failureText(reason: 'unreachable' | 'invalid_input'): string {
  return reason === 'unreachable'
    ? 'Bu güzergâhta güvenli şarj payıyla ulaşılabilecek bir istasyon dizisi bulunamadı.'
    : 'Girilen değerler geçersiz.';
}

function StopCard({ stop, index, onStation }: { stop: Stop; index: number; onStation: (st: Station) => void }) {
  return (
    <Card>
      <View style={s.stopHead}>
        <Text style={s.stopNo}>{index + 1}</Text>
        <View style={{ flex: 1 }}>
          <Pressable accessibilityRole="button" accessibilityHint="İstasyon ayrıntılarını açar" onPress={() => onStation(stop.station)}>
            <Text style={s.stopName}>{stop.station.name}</Text>
          </Pressable>
          <Body muted>
            {formatKm(stop.atKm)} · {stop.station.powerKw ? `${stop.station.powerKw} kW` : 'güç bilinmiyor'}
          </Body>
        </View>
      </View>
      <Body>
        Varış {formatSoc(stop.arriveSoc)} → çıkış {formatSoc(stop.departSoc)} · şarj ~{formatDuration(stop.chargeMin)}
      </Body>
      {stop.backup ? (
        <Pressable accessibilityRole="button" onPress={() => stop.backup && onStation(stop.backup)}>
          <Body muted>
            Yedek: <Text style={{ color: colors.cyan }}>{stop.backup.name}</Text>
          </Body>
        </Pressable>
      ) : (
        <Warn>Yakında yedek istasyon yok. Bu durağa varmadan şarjınızı kontrol edin.</Warn>
      )}
    </Card>
  );
}

export function ResultScreen({
  plan,
  selected,
  onSelect,
  onStation,
  onStartTrip,
  onNewPlan,
}: {
  plan: SavedPlan | null;
  selected: Key;
  onSelect: (k: Key) => void;
  onStation: (st: Station) => void;
  onStartTrip: () => void;
  onNewPlan: () => void;
}) {
  if (!plan) {
    return (
      <Screen>
        <Card>
          <Title>Henüz plan yok</Title>
          <Body muted>Planla sekmesinden başlangıç, varış ve aracınızı seçin.</Body>
          <Button title="Plan yap" onPress={onNewPlan} />
        </Card>
      </Screen>
    );
  }

  const option = plan.options.find((o) => o.key === selected) ?? plan.options[0]!;
  const result = option.result;

  return (
    <Screen>
      <Card tone="hero">
        <View style={s.row}>
          <Title>
            {plan.fromName} → {plan.toName}
          </Title>
          {plan.sample && <Pill tone="red">DENEME</Pill>}
        </View>
        <Body muted>
          {formatKm(plan.distanceKm)} · başlangıç {formatSoc(plan.startSoc)} · {plan.tempC} °C · {plan.cruiseKmh} km/sa
        </Body>
        {plan.sample && (
          <Warn>
            Örnek güzergâh (deneme): yol çizgisi yaklaşık elle çizilmiştir, gerçek yol daha uzundur. Bu planla yola çıkmayın.
          </Warn>
        )}
        <Segmented
          options={plan.options.map((o) => ({ key: o.key, label: OPTION_LABEL[o.key] }))}
          value={option.key}
          onChange={onSelect}
        />
      </Card>

      {result.ok ? (
        <>
          <Card>
            <View style={s.summary}>
              <View>
                <Label>Toplam süre (tahmini)</Label>
                <Text style={s.big}>{formatDuration(result.totalMinutes)}</Text>
              </View>
              <View>
                <Label>Mola</Label>
                <Text style={s.big}>{result.stops.length}</Text>
              </View>
              <View>
                <Label>Varış şarjı</Label>
                <Text style={s.big}>{formatSoc(result.arrivalSoc)}</Text>
              </View>
            </View>
            {!plan.vehicleVerified && <Pill>TAHMİNİ ARAÇ VERİSİ</Pill>}
          </Card>

          <RouteMap line={plan.line} stops={result.stops} />

          {result.stops.length === 0 ? (
            <Card>
              <Body>Bu güzergâhta şarj molası gerekmiyor (tahmini).</Body>
            </Card>
          ) : (
            result.stops.map((st, i) => <StopCard key={`${st.station.id}-${i}`} stop={st} index={i} onStation={onStation} />)
          )}

          <PlanDisclaimer estimated={!plan.vehicleVerified} />
          {!plan.sample && <Button title="Yolculuğu başlat" onPress={onStartTrip} />}
          <Button kind="ghost" title="Yeni plan" onPress={onNewPlan} />
        </>
      ) : (
        <>
          <Card tone="bad">
            <Title>Plan yok</Title>
            <Body>{failureText(result.reason)}</Body>
            {result.suggestion !== '' && <Body muted>Öneri: {result.suggestion}</Body>}
          </Card>
          <PlanDisclaimer estimated={!plan.vehicleVerified} />
          <Button kind="ghost" title="Ayarları değiştir" onPress={onNewPlan} />
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexWrap: 'wrap' },
  summary: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.m },
  big: { color: colors.text, fontSize: 21, fontWeight: '800', marginTop: 2 },
  stopHead: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  stopNo: {
    color: colors.ink,
    backgroundColor: colors.cyan,
    width: 28,
    height: 28,
    borderRadius: 14,
    textAlign: 'center',
    lineHeight: 28,
    fontWeight: '800',
    overflow: 'hidden',
  },
  stopName: { color: colors.text, fontSize: 16, fontWeight: '700' },
});
