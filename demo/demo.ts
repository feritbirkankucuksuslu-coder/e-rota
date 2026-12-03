// Atılabilir deneme ekranı: gerçek motor, gerçek harita, yaklaşık güzergâh ve uydurma istasyonlar.
import { loadVehicles, planTrip, type RouteStation } from '../packages/engine/src/index.js';

type LatLon = [number, number];
const ROUTES: { name: string; from: string; to: string; points: LatLon[] }[] = [
  {
    name: 'İstanbul → Ankara', from: 'İstanbul', to: 'Ankara',
    points: [[40.992, 29.127], [40.802, 29.431], [40.766, 29.94], [40.757, 30.378], [40.838, 31.163], [40.735, 31.606], [40.8, 32.197], [40.47, 32.65], [40.205, 32.682], [39.933, 32.86]],
  },
  {
    name: 'İstanbul → İzmir', from: 'İstanbul', to: 'İzmir',
    points: [[40.992, 29.127], [40.802, 29.431], [40.69, 29.61], [40.43, 29.16], [40.19, 29.06], [40.02, 28.4], [39.65, 27.88], [39.19, 27.61], [38.61, 27.43], [38.423, 27.142]],
  },
  {
    name: 'Ankara → Antalya', from: 'Ankara', to: 'Antalya',
    points: [[39.933, 32.86], [39.58, 32.14], [39.1, 31.55], [38.756, 30.539], [38.07, 30.17], [37.76, 30.55], [37.42, 30.59], [36.897, 30.713]],
  },
];

const ROAD_FACTOR = 1.1; // düz çizgiler gerçek yoldan kısadır
const STATION_GAP_KM = 45;
const POWERS = [120, 180, 60, 180, 120, 150];

function haversineKm([a, b]: LatLon, [c, d]: LatLon): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((c - a) * rad) / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(((d - b) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

function buildRoute(index: number) {
  const route = ROUTES[index]!;
  const marks = [0];
  for (let i = 1; i < route.points.length; i++) marks.push(marks[i - 1]! + haversineKm(route.points[i - 1]!, route.points[i]!) * ROAD_FACTOR);
  const totalKm = Math.round(marks.at(-1)!);
  const at = (km: number): LatLon => {
    const i = Math.max(1, marks.findIndex((m) => m >= km));
    const t = (km - marks[i - 1]!) / (marks[i]! - marks[i - 1]!);
    const [p, q] = [route.points[i - 1]!, route.points[i]!];
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  };
  const stations: RouteStation[] = [];
  for (let n = 0, km = STATION_GAP_KM; km < totalKm - 20; n++, km += STATION_GAP_KM) {
    const [lat, lon] = at(km);
    const ad = String.fromCharCode(65 + n);
    const kw = POWERS[n % POWERS.length]!;
    stations.push({
      atKm: km, detourKm: 1,
      station: { id: ad, name: `Örnek istasyon ${ad}`, operator: null, lat, lon, powerKw: kw, connectors: ['CCS2'], source: 'osm', updatedAt: '2026-12-03' },
    });
  }
  return { ...route, totalKm, stations };
}

const vehicles = loadVehicles();
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const input = (id: string) => el<HTMLInputElement>(id);
const num = (id: string) => input(id).valueAsNumber;
for (const v of vehicles) el('vehicle').append(new Option(v.name, v.id));
ROUTES.forEach((r, i) => el('route').append(new Option(r.name, String(i))));

function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  n.className = cls;
  n.append(...children);
  return n;
}

// Harita (Leaflet sayfaya CDN'den yüklenir; yüklenemezse plan yine çalışır)
const L = (window as any).L;
let map: any;
let layer: any;
let shownRoute = -1;
const stopMarkers: any[] = [];
if (L) {
  map = L.map('map', { zoomControl: true, scrollWheelZoom: true });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> katkıcıları',
  }).addTo(map);
  layer = L.layerGroup().addTo(map);
  new ResizeObserver(() => map.invalidateSize()).observe(el('map'));
} else {
  el('map').classList.add('map-failed');
  el('map').textContent = 'Harita yüklenemedi. İnternet bağlantısını kontrol edin.';
}

const pin = (cls: string, text: string, size: number) =>
  L.divIcon({ className: '', html: node('div', `pin ${cls}`, text).outerHTML.replace('class=', `style="width:${size}px;height:${size}px" class=`), iconSize: [size, size] });

function drawMap(index: number, route: ReturnType<typeof buildRoute>, stops: { id: string; label: string }[]): void {
  if (!map) return;
  layer.clearLayers();
  stopMarkers.length = 0;
  L.polyline(route.points, { color: '#22d3ee', weight: 11, opacity: 0.18 }).addTo(layer);
  const line = L.polyline(route.points, { color: '#22d3ee', weight: 3.5 }).addTo(layer);
  for (const { station } of route.stations) {
    if (stops.some((s) => s.id === station.id)) continue;
    L.circleMarker([station.lat, station.lon], { radius: 5, color: '#cbd5e1', weight: 1.5, fillColor: '#475569', fillOpacity: 1 })
      .bindPopup(node('div', '', `${station.name} · ${station.powerKw} kW`)).addTo(layer);
  }
  stops.forEach((s, i) => {
    const { station } = route.stations.find((r) => r.station.id === s.id)!;
    stopMarkers.push(
      L.marker([station.lat, station.lon], { icon: pin('stop-pin', String(i + 1), 28), zIndexOffset: 500, title: station.name })
        .bindPopup(node('div', '', node('b', '', station.name), node('div', '', s.label))).addTo(layer),
    );
  });
  [[route.points[0]!, 'A', route.from], [route.points.at(-1)!, 'B', route.to]].forEach(([p, letter, title]) =>
    L.marker(p, { icon: pin('end-pin', letter as string, 26), title }).bindPopup(node('div', '', title as string)).addTo(layer),
  );
  if (shownRoute !== index) {
    map.fitBounds(line.getBounds(), { padding: [28, 28] });
    shownRoute = index;
  }
}

const pct = (x: number) => `%${Math.floor(x)}`;
const duration = (min: number) => `${Math.floor(Math.round(min) / 60)} sa ${Math.round(min) % 60} dk`;
const stat = (value: string, label: string) => node('div', '', node('b', '', value), node('small', '', label));

function render(): void {
  el('startOut').textContent = `%${num('start')}`;
  el('arriveOut').textContent = `%${num('arrive')}`;
  const index = Number(el<HTMLSelectElement>('route').value);
  const route = buildRoute(index);
  const result = planTrip({
    vehicle: vehicles.find((v) => v.id === el<HTMLSelectElement>('vehicle').value)!,
    segments: [{ distanceKm: route.totalKm, speedKmh: num('speed'), climbM: 0, descentM: 0, tempC: num('temp') }],
    stations: route.stations,
    startSoc: num('start'),
    minArrivalSoc: num('arrive'),
    loadKg: num('load'),
    preference: el<HTMLSelectElement>('pref').value as 'fastest' | 'fewest',
  });
  const out = el('result');
  if (!result.ok) {
    out.replaceChildren(node('div', 'glass bad', node('strong', '', 'Plan çıkmadı'), result.suggestion));
    drawMap(index, route, []);
    return;
  }
  out.replaceChildren(node('div', 'glass summary',
    stat(duration(result.totalMinutes), `toplam · ~${route.totalKm} km`),
    stat(String(result.stops.length), 'şarj durağı'),
    stat(pct(result.arrivalSoc), 'varışta şarj'),
  ));
  const labels = result.stops.map((s) => ({
    id: s.station.id,
    label: `Varış ${pct(s.arriveSoc)} → ayrılış ${pct(s.departSoc)} · ~${Math.ceil(s.chargeMin)} dk`,
  }));
  result.stops.forEach((s, i) => {
    const before = node('i', 'before');
    before.style.width = `${s.arriveSoc}%`;
    const after = node('i', 'after');
    after.style.width = `${s.departSoc}%`;
    const card = node('button', 'glass stop',
      node('span', 'num', String(i + 1)),
      node('span', '',
        node('strong', '', s.station.name),
        node('span', 'meta', `${Math.round(s.atKm)}. km · ${s.station.powerKw} kW`),
        node('span', 'bar', after, before),
        node('span', 'meta', labels[i]!.label),
        node('span', s.backup ? 'meta' : 'meta nobackup', s.backup ? `Yedek: ${s.backup.name}` : 'Uyarı: ulaşılabilir yedek istasyon yok'),
      ),
    );
    card.type = 'button';
    card.addEventListener('click', () => {
      const marker = stopMarkers[i];
      if (!marker) return;
      map.setView(marker.getLatLng(), 10);
      marker.openPopup();
      el('map').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    out.append(card);
  });
  drawMap(index, route, labels);
}

el('route').addEventListener('change', render);
el('form').addEventListener('input', render);
el('form').addEventListener('submit', (e) => e.preventDefault());
render();
