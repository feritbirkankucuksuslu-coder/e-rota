import type { Stop } from '@e-rota/engine';
import type { LatLon } from '@e-rota/route';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Polyline, Text as SvgText } from 'react-native-svg';
import { OSM_ATTRIBUTION } from '../config';
import { colors } from '../theme';

export type RouteMapProps = { line: LatLon[]; stops: Stop[]; height?: number };

/**
 * Web önizlemesi için harita yerine şema: yerel MapLibre bileşeni web'de çalışmaz.
 * Karo indirmez; yalnız rota çizgisini ve durakları ölçekli çizer.
 */
export function RouteMap({ line, stops, height = 300 }: RouteMapProps) {
  const W = 600;
  const H = 400;
  const pad = 30;
  const midLat = (line.reduce((a, p) => a + p.lat, 0) / line.length) * (Math.PI / 180);
  const kx = Math.cos(midLat);
  const xs = line.map((p) => p.lon * kx);
  const ys = line.map((p) => p.lat);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((W - 2 * pad) / Math.max(maxX - minX, 1e-6), (H - 2 * pad) / Math.max(maxY - minY, 1e-6));
  const ox = (W - (maxX - minX) * scale) / 2;
  const oy = (H - (maxY - minY) * scale) / 2;
  const px = (p: LatLon) => ({ x: ox + (p.lon * kx - minX) * scale, y: H - (oy + (p.lat - minY) * scale) });
  const pts = line.map(px).map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');
  const a = px(line[0]!);
  const b = px(line[line.length - 1]!);
  return (
    <View style={[st.wrap, { height }]} accessibilityLabel="Rota şeması">
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        <Polyline points={pts} fill="none" stroke={colors.cyan} strokeOpacity={0.25} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
        <Polyline points={pts} fill="none" stroke={colors.cyan} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
        <Circle cx={a.x} cy={a.y} r={7} fill="#ffffff" stroke={colors.cyan} strokeWidth={2} />
        <Circle cx={b.x} cy={b.y} r={7} fill="#ffffff" stroke={colors.cyan} strokeWidth={2} />
        {stops.map((s, i) => {
          const q = px({ lat: s.station.lat, lon: s.station.lon });
          return (
            <G key={`${s.station.id}-${i}`}>
              <Circle cx={q.x} cy={q.y} r={12} fill={colors.green} stroke="#ffffff" strokeWidth={2} />
              <SvgText x={q.x} y={q.y + 4} fontSize={12} fontWeight="bold" fill={colors.ink} textAnchor="middle">
                {String(i + 1)}
              </SvgText>
            </G>
          );
        })}
      </Svg>
      <Text style={st.note}>Web önizlemesi: harita yerine şema</Text>
      <Text style={st.attr}>{OSM_ATTRIBUTION}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, backgroundColor: '#0a1322' },
  note: { position: 'absolute', left: 8, top: 6, fontSize: 10, color: colors.muted },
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
