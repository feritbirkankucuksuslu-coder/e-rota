import { Camera, GeoJSONSource, Layer, Map } from '@maplibre/maplibre-react-native';
import type { Stop } from '@e-rota/engine';
import type { LatLon } from '@e-rota/route';
import { StyleSheet, Text, View } from 'react-native';
import { MAP_STYLE_URL, OSM_ATTRIBUTION } from '../config';
import { colors } from '../theme';

export type RouteMapProps = { line: LatLon[]; stops: Stop[]; height?: number };

export function boundsOf(line: LatLon[]): [number, number, number, number] {
  let w = 180, s = 90, e = -180, n = -90;
  for (const p of line) {
    w = Math.min(w, p.lon); e = Math.max(e, p.lon);
    s = Math.min(s, p.lat); n = Math.max(n, p.lat);
  }
  return [w, s, e, n];
}

/** Yerel harita (MapLibre + OpenFreeMap). Geliştirme derlemesi gerektirir; Expo Go'da çalışmaz. */
export function RouteMap({ line, stops, height = 300 }: RouteMapProps) {
  const route: GeoJSON.Feature = {
    type: 'Feature',
    properties: {},
    geometry: { type: 'LineString', coordinates: line.map((p) => [p.lon, p.lat]) },
  };
  const points: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: [
      ...stops.map((s, i) => ({
        type: 'Feature' as const,
        properties: { kind: 'stop', label: String(i + 1) },
        geometry: { type: 'Point' as const, coordinates: [s.station.lon, s.station.lat] },
      })),
      ...[line[0]!, line[line.length - 1]!].map((p) => ({
        type: 'Feature' as const,
        properties: { kind: 'end', label: '' },
        geometry: { type: 'Point' as const, coordinates: [p.lon, p.lat] },
      })),
    ],
  };
  return (
    <View style={[st.wrap, { height }]} accessibilityLabel="Rota haritası">
      <Map style={StyleSheet.absoluteFill} mapStyle={MAP_STYLE_URL} logo={false} attribution compass={false}>
        <Camera initialViewState={{ bounds: boundsOf(line), padding: { top: 36, right: 36, bottom: 36, left: 36 } }} />
        <GeoJSONSource id="route" data={route}>
          <Layer id="route-glow" type="line" paint={{ 'line-color': colors.cyan, 'line-width': 9, 'line-opacity': 0.25 }} layout={{ 'line-join': 'round', 'line-cap': 'round' }} />
          <Layer id="route-line" type="line" paint={{ 'line-color': colors.cyan, 'line-width': 4 }} layout={{ 'line-join': 'round', 'line-cap': 'round' }} />
        </GeoJSONSource>
        <GeoJSONSource id="points" data={points}>
          <Layer
            id="points-circle"
            type="circle"
            paint={{
              'circle-radius': ['match', ['get', 'kind'], 'stop', 11, 7],
              'circle-color': ['match', ['get', 'kind'], 'stop', colors.green, '#ffffff'],
              'circle-stroke-color': ['match', ['get', 'kind'], 'stop', '#ffffff', colors.cyan],
              'circle-stroke-width': 2,
            }}
          />
          <Layer
            id="points-label"
            type="symbol"
            layout={{ 'text-field': ['get', 'label'], 'text-size': 12, 'text-allow-overlap': true }}
            paint={{ 'text-color': colors.ink }}
          />
        </GeoJSONSource>
      </Map>
      <Text style={st.attr}>{OSM_ATTRIBUTION} · OpenFreeMap</Text>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, backgroundColor: '#0a1322' },
  attr: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    fontSize: 10,
    color: colors.muted,
    backgroundColor: 'rgba(5, 10, 20, 0.8)',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
});
