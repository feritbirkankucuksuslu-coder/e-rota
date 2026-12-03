import type { Vehicle } from '@e-rota/engine';
import { type LatLon, searchPlaces } from '@e-rota/route';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Body, Button, Card, Chip, Label, Pill, Screen, Stepper, Title, Warn } from '../components/ui';
import { colors, radius, space } from '../theme';

export type Place = { name: string; point: LatLon };

export type PlanForm = {
  from: Place;
  to: Place;
  vehicle: Vehicle;
  startSoc: number;
  minArrivalSoc: number;
  tempC: number;
  cruiseKmh: number;
  loadKg: number;
};

export type PlanSettings = Omit<PlanForm, 'from' | 'to' | 'vehicle'> & { vehicleId: string };

type Props = {
  vehicles: Vehicle[];
  routerReady: boolean;
  busy: boolean;
  error: string | null;
  settings: PlanSettings;
  onSettings: (s: PlanSettings) => void;
  locate: () => Promise<LatLon | null>;
  onPlan: (form: PlanForm) => void;
  onSample: (form: Omit<PlanForm, 'from' | 'to'>) => void;
};

/** İl / ilçe arama kutusu; seçim yapılınca adı gösterir. */
function PlacePicker({
  label,
  value,
  onChange,
  allowLocate,
  locate,
}: {
  label: string;
  value: Place | null;
  onChange: (p: Place | null) => void;
  allowLocate?: boolean;
  locate?: () => Promise<LatLon | null>;
}) {
  const [query, setQuery] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const hits = value ? [] : searchPlaces(query, 6);

  const useMyLocation = async () => {
    if (!locate) return;
    setLocating(true);
    setNote(null);
    const p = await locate();
    setLocating(false);
    if (p) onChange({ name: 'Konumum', point: p });
    else setNote('Konum izni yok ya da konum alınamadı. Başlangıcı aşağıdan elle seçin.');
  };

  return (
    <View style={{ gap: space.s }}>
      <Label>{label}</Label>
      {value ? (
        <View style={s.selected}>
          <Text style={s.selectedText}>{value.name}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`${label} değiştir`} onPress={() => onChange(null)}>
            <Text style={s.change}>Değiştir</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {allowLocate && (
            <Button kind="ghost" title={locating ? 'Konum alınıyor…' : '◎ Konumumu kullan'} onPress={useMyLocation} disabled={locating} />
          )}
          {note && <Body muted>{note}</Body>}
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="İl veya ilçe yazın (ör. Bolu)"
            placeholderTextColor={colors.muted}
            style={s.input}
            accessibilityLabel={`${label} ara`}
            autoCorrect={false}
          />
          {hits.map((h) => (
            <Pressable
              key={`${h.name}-${h.lat}`}
              accessibilityRole="button"
              onPress={() => {
                onChange({ name: h.name, point: { lat: h.lat, lon: h.lon } });
                setQuery('');
              }}
              style={s.hit}
            >
              <Text style={s.hitText}>{h.name}</Text>
            </Pressable>
          ))}
          {query.trim() !== '' && hits.length === 0 && <Body muted>Eşleşen yer yok. Yalnız il ve ilçe merkezleri aranır.</Body>}
        </>
      )}
    </View>
  );
}

export function PlanScreen({ vehicles, routerReady, busy, error, settings, onSettings, locate, onPlan, onSample }: Props) {
  const [from, setFrom] = useState<Place | null>(null);
  const [to, setTo] = useState<Place | null>(null);
  const vehicle = vehicles.find((v) => v.id === settings.vehicleId) ?? vehicles[0];
  const set = <K extends keyof PlanSettings>(k: K, v: PlanSettings[K]) => onSettings({ ...settings, [k]: v });

  if (!vehicle) {
    return (
      <Screen>
        <Card tone="bad">
          <Title>Araç kataloğu okunamadı</Title>
          <Body>Uygulama paketinde araç verisi bulunamadı. Plan yapılamıyor.</Body>
        </Card>
      </Screen>
    );
  }

  const base = {
    vehicle,
    startSoc: settings.startSoc,
    minArrivalSoc: settings.minArrivalSoc,
    tempC: settings.tempC,
    cruiseKmh: settings.cruiseKmh,
    loadKg: settings.loadKg,
  };

  return (
    <Screen>
      <Card tone="hero">
        <Title>Nereye gidiyoruz?</Title>
        {routerReady ? (
          <>
            <PlacePicker label="Nereden" value={from} onChange={setFrom} allowLocate locate={locate} />
            <PlacePicker label="Nereye" value={to} onChange={setTo} />
          </>
        ) : (
          <Warn>
            Rota servisi ayarlı değil (EXPO_PUBLIC_ROUTER_URL boş). Gerçek güzergâh hesaplanamaz. Uygulamayı yalnız
            aşağıdaki örnek güzergâhla (İstanbul → Ankara, yaklaşık çizgi) deneyebilirsiniz; bu bir yolculuk planı değildir.
          </Warn>
        )}
      </Card>

      <Card>
        <Label>Araç</Label>
        <View style={s.chips}>
          {vehicles.map((v) => (
            <Chip key={v.id} label={v.name} on={v.id === vehicle.id} onPress={() => set('vehicleId', v.id)} />
          ))}
        </View>
        <View style={s.row}>
          <Body muted>
            {vehicle.usableKwh} kWh kullanılabilir · en çok {vehicle.maxDcKw} kW DC · {vehicle.connectors.join(', ')}
          </Body>
          {!vehicle.verified && <Pill>TAHMİNİ</Pill>}
        </View>
        {!vehicle.verified && (
          <Body muted>Bu aracın değerleri doğrulanmadı; istasyona varış payı en az %20 tutulur.</Body>
        )}
      </Card>

      <Card>
        <View style={s.grid}>
          <Stepper label="Şu anki şarj" value={settings.startSoc} onChange={(v) => set('startSoc', v)} min={5} max={100} step={5} unit="%" />
          <Stepper label="En az varış" value={settings.minArrivalSoc} onChange={(v) => set('minArrivalSoc', v)} min={10} max={80} step={5} unit="%" />
          <Stepper label="Dış sıcaklık" value={settings.tempC} onChange={(v) => set('tempC', v)} min={-20} max={45} step={5} unit="°C" />
          <Stepper label="Seyir hızı" value={settings.cruiseKmh} onChange={(v) => set('cruiseKmh', v)} min={60} max={140} step={10} unit="km/sa" />
          <Stepper label="Ek yük" value={settings.loadKg} onChange={(v) => set('loadKg', v)} min={0} max={600} step={50} unit="kg" />
        </View>
      </Card>

      {error && (
        <Card tone="bad">
          <Title>Plan yapılamadı</Title>
          <Body>{error}</Body>
        </Card>
      )}

      {busy ? (
        <View style={s.busy}>
          <ActivityIndicator color={colors.cyan} />
          <Body muted>Güzergâh ve yükseklik verisi alınıyor…</Body>
        </View>
      ) : routerReady ? (
        <Button
          title="Planla"
          disabled={!from || !to}
          accessibilityHint="Güzergâhı ve şarj duraklarını hesaplar"
          onPress={() => from && to && onPlan({ ...base, from, to })}
        />
      ) : (
        <Button kind="ghost" title="Örnek güzergâhı hesapla (deneme)" onPress={() => onSample(base)} />
      )}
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
    fontSize: 15,
  },
  hit: { paddingVertical: 9, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  hitText: { color: colors.text, fontSize: 15 },
  selected: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.input,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.cyan,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  selectedText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  change: { color: colors.cyan, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginTop: space.s },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexWrap: 'wrap' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  busy: { alignItems: 'center', gap: space.s, paddingVertical: space.l },
});
