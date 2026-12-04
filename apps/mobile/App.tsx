import AsyncStorage from '@react-native-async-storage/async-storage';
import { type Station, type Vehicle, loadVehicles } from '@e-rota/engine';
import { type JourneyOption, type LatLon, JourneyError, type Router, planJourney, terrariumElevation, valhallaRouter } from '@e-rota/route';
import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import stationFile from './assets/data/stations.json';
import { TeslaBackdrop } from './src/components/TeslaBackdrop';
import { Header } from './src/components/ui';
import { SAMPLE_ROUTE, config, sampleRouter } from './src/config';
import { decodePng } from './src/png';
import { loadRouterUrl, saveRouterUrl } from './src/routerSetting';
import { type Place, type PlanForm, PlanScreen, type PlanSettings } from './src/screens/PlanScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { ResultScreen } from './src/screens/ResultScreen';
import { StationScreen } from './src/screens/StationScreen';
import { TripScreen } from './src/screens/TripScreen';
import { type SavedPlan, loadPlan, savePlan } from './src/storage';
import { colors } from './src/theme';

type Tab = 'plan' | 'result' | 'trip' | 'profile';
const TABS: { key: Tab; label: string }[] = [
  { key: 'plan', label: 'Planla' },
  { key: 'result', label: 'Plan' },
  { key: 'trip', label: 'Yolculuk' },
  { key: 'profile', label: 'Profil' },
];

/** Uygulamaya gömülü istasyon dosyası (OSM, ODbL). */
const STATIONS = stationFile as unknown as { fetchedAt: string; stations: Station[] };

function safeVehicles(): Vehicle[] {
  try {
    return loadVehicles();
  } catch {
    return [];
  }
}

/** Her hatayı okunur Türkçe mesaja çevirir. */
function errorText(e: unknown): string {
  if (e instanceof JourneyError) return e.message;
  return 'Beklenmeyen bir hata oluştu. İnternet bağlantınızı kontrol edip tekrar deneyin.';
}

/** Konum izni ister ve konumu okur; izin yoksa ya da okunamazsa null. */
async function locate(): Promise<LatLon | null> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return null;
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { lat: pos.coords.latitude, lon: pos.coords.longitude };
  } catch {
    return null;
  }
}

type Request = Omit<PlanForm, 'from' | 'to'> & { from: Place; to: Place; sample: boolean };

async function computePlan(req: Request, router: Router): Promise<SavedPlan> {
  const { route, options } = await planJourney(
    {
      from: req.from.point,
      to: req.to.point,
      vehicle: req.vehicle,
      stations: STATIONS.stations,
      startSoc: req.startSoc,
      minArrivalSoc: req.minArrivalSoc,
      loadKg: req.loadKg,
      tempC: req.tempC,
      cruiseKmh: req.cruiseKmh,
    },
    { router, elevation: terrariumElevation(decodePng) },
  );
  return {
    v: 1,
    savedAt: new Date().toISOString(),
    sample: req.sample,
    fromName: req.from.name,
    toName: req.to.name,
    from: req.from.point,
    to: req.to.point,
    vehicleId: req.vehicle.id,
    vehicleVerified: req.vehicle.verified,
    startSoc: req.startSoc,
    minArrivalSoc: req.minArrivalSoc,
    loadKg: req.loadKg,
    tempC: req.tempC,
    cruiseKmh: req.cruiseKmh,
    distanceKm: route.distanceKm,
    line: route.line,
    options,
  };
}

export default function App() {
  const vehicles = useMemo(safeVehicles, []);
  const [routerUrl, setRouterUrl] = useState(config.routerUrl);
  useEffect(() => {
    void loadRouterUrl(AsyncStorage, config.routerUrl).then(setRouterUrl);
  }, []);
  const router = useMemo(() => valhallaRouter(routerUrl), [routerUrl]);
  const onRouterUrl = (url: string) => {
    setRouterUrl(url);
    void saveRouterUrl(AsyncStorage, url).catch(() => undefined);
  };
  const [tab, setTab] = useState<Tab>('plan');
  const [station, setStation] = useState<Station | null>(null);
  const [plan, setPlan] = useState<SavedPlan | null>(null);
  const [selected, setSelected] = useState<JourneyOption['key']>('fastest');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<PlanSettings>({
    vehicleId: vehicles[0]?.id ?? '',
    startSoc: 80,
    minArrivalSoc: 15,
    tempC: 20,
    cruiseKmh: 110,
    loadKg: 0,
  });

  // Son plan açılışta okunur; bozuk/eski kayıt sessizce yok sayılır.
  useEffect(() => {
    let alive = true;
    loadPlan(AsyncStorage)
      .then((p) => {
        if (alive && p) setPlan(p);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (station) {
        setStation(null);
        return true;
      }
      if (tab !== 'plan') {
        setTab('plan');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [station, tab]);

  const run = async (req: Request, r: Router, after: Tab) => {
    setBusy(true);
    setError(null);
    try {
      const p = await computePlan(req, r);
      setPlan(p);
      setSelected('fastest');
      setTab(after);
      void savePlan(AsyncStorage, p);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const onPlan = (form: PlanForm) => {
    if (!router) return;
    void run({ ...form, sample: false }, router, 'result');
  };

  const onSample = (form: Omit<PlanForm, 'from' | 'to'>) => {
    const first = SAMPLE_ROUTE.line[0]!;
    const last = SAMPLE_ROUTE.line[SAMPLE_ROUTE.line.length - 1]!;
    void run(
      {
        ...form,
        from: { name: `${SAMPLE_ROUTE.fromName} (örnek)`, point: first },
        to: { name: `${SAMPLE_ROUTE.toName} (örnek)`, point: last },
        sample: true,
      },
      sampleRouter(),
      'result',
    );
  };

  const onReplan = (from: Place, startSoc: number) => {
    if (!plan || plan.sample || !router) {
      setError('Rota servisi ayarlı olmadığından yeniden hesaplanamıyor.');
      return;
    }
    const vehicle = vehicles.find((v) => v.id === plan.vehicleId);
    if (!vehicle) {
      setError('Plandaki araç artık katalogda yok. Yeni plan yapın.');
      return;
    }
    void run(
      {
        vehicle,
        from,
        to: { name: plan.toName, point: plan.to },
        startSoc,
        minArrivalSoc: plan.minArrivalSoc,
        loadKg: plan.loadKg,
        tempC: plan.tempC,
        cruiseKmh: plan.cruiseKmh,
        sample: false,
      },
      router,
      'trip',
    );
  };

  const go = (t: Tab) => {
    setStation(null);
    setError(null);
    setTab(t);
  };

  let body;
  if (station) {
    body = <StationScreen station={station} onBack={() => setStation(null)} />;
  } else if (tab === 'plan') {
    body = (
      <PlanScreen
        vehicles={vehicles}
        routerReady={router !== null}
        busy={busy}
        error={error}
        settings={settings}
        onSettings={setSettings}
        locate={locate}
        onPlan={onPlan}
        onSample={onSample}
      />
    );
  } else if (tab === 'result') {
    body = (
      <ResultScreen
        plan={plan}
        selected={selected}
        onSelect={setSelected}
        onStation={setStation}
        onStartTrip={() => go('trip')}
        onNewPlan={() => go('plan')}
      />
    );
  } else if (tab === 'trip') {
    body = (
      <TripScreen
        plan={plan}
        selected={selected}
        busy={busy}
        error={error}
        locate={locate}
        onStation={setStation}
        onReplan={onReplan}
        onNewPlan={() => go('plan')}
      />
    );
  } else {
    body = (
      <ProfileScreen
        vehicles={vehicles}
        vehicleId={settings.vehicleId}
        onVehicle={(id) => setSettings({ ...settings, vehicleId: id })}
        stationCount={STATIONS.stations.length}
        stationsFetchedAt={STATIONS.fetchedAt}
        routerReady={router !== null}
        routerUrl={routerUrl}
        onRouterUrl={onRouterUrl}
      />
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={s.root}>
        <TeslaBackdrop />
        <SafeAreaView style={s.safe} edges={['top', 'left', 'right', 'bottom']}>
          <Header />
          <View style={s.body}>{body}</View>
          <View style={s.tabs} accessibilityRole="tablist">
            {TABS.map((t) => {
              const on = !station && t.key === tab;
              return (
                <Pressable
                  key={t.key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() => go(t.key)}
                  style={s.tab}
                >
                  <Text style={[s.tabText, on && { color: colors.cyan }]}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  body: { flex: 1 },
  tabs: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.panelStrong,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  tabText: { color: colors.muted, fontWeight: '700', fontSize: 13 },
});
