import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../theme';

/** Arka plan: ışık hâleleri ve hafif Nikola Tesla silüeti (kendi çizimimiz, demodan). */
export function TeslaBackdrop() {
  const { width, height } = useWindowDimensions();
  const h = Math.min(height * 0.88, 880);
  const w = (h * 600) / 760;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="glowA" cx="8%" cy="-8%" rx="90%" ry="55%">
            <Stop offset="0" stopColor="#22d3ee" stopOpacity={0.17} />
            <Stop offset="1" stopColor="#22d3ee" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="glowB" cx="105%" cy="110%" rx="80%" ry="60%">
            <Stop offset="0" stopColor="#4ade80" stopOpacity={0.11} />
            <Stop offset="1" stopColor="#4ade80" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill={colors.bg} />
        <Rect x={0} y={0} width={width} height={height} fill="url(#glowA)" />
        <Rect x={0} y={0} width={width} height={height} fill="url(#glowB)" />
      </Svg>
      <Svg
        viewBox="0 0 600 760"
        width={w}
        height={h}
        opacity={0.13}
        style={{ position: 'absolute', bottom: 0, left: (width - w) / 2 }}
      >
        <Defs>
          <LinearGradient id="tfill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.silhouette} stopOpacity={1} />
            <Stop offset="1" stopColor={colors.silhouette} stopOpacity={0.15} />
          </LinearGradient>
        </Defs>
        <G fill="none" stroke={colors.silhouette} strokeWidth={1.2} opacity={0.55}>
          <Circle cx={300} cy={270} r={215} strokeDasharray="2 9" />
          <Circle cx={300} cy={270} r={262} strokeDasharray="90 26 6 26" />
          <Path d="M96 200 62 188l12-26-44-12 8-30L4 96M505 196l36-20-8-28 42-6-4-34 28-14M120 420l-40 16 10 24-46 20 6 30M486 418l44 12-6 28 44 14-2 36" />
        </G>
        <G fill="url(#tfill)">
          <Path d="M299 78c-22-22-62-24-92-6-34 20-50 62-47 106 2 28 8 50 20 66-2-34 4-62 14-82 16-6 44-18 66-36 20-16 32-30 39-48Zm3 0c22-22 62-24 92-6 34 20 50 62 47 106-2 28-8 50-20 66 2-34-4-62-14-82-16-6-44-18-66-36-20-16-32-30-39-48Z" />
          <Path opacity={0.5} d="M301 122c-24 34-66 54-100 62-8 24-12 52-10 84 3 46 18 88 42 118 20 25 44 44 67 44s47-19 67-44c24-30 39-72 42-118 2-32-2-60-10-84-34-8-74-28-98-62Z" />
          <Path d="M190 246c-18-8-26 6-22 28s16 42 30 40c-6-20-9-44-8-68Zm220 0c18-8 26 6 22 28s-16 42-30 40c6-20 9-44 8-68Z" />
          <Path d="M214 232c18-13 44-15 66-4-22-2-44 0-66 4Zm172 0c-18-13-44-15-66-4 22-2 44 0 66 4ZM225 253c12-9 31-9 43 1-13 7-31 7-43-1Zm150 0c-12-9-31-9-43 1 13 7 31 7 43-1Z" />
          <Path d="M296 248c0 28-4 52-17 72 6 10 14 8 21 13 7-5 15-3 21-13-9-12-12-18-14-24-1 12 4 22 8 27-9-1-10 4-15 4s-8-5-14-4c8-18 12-44 10-75Z" />
          <Path d="M300 341c-12-10-36-8-48 4-6 6-14 9-22 8 12 12 30 11 44 5 10-4 18-5 26-2 8-3 16-2 26 2 14 6 32 7 44-5-8 1-16-2-22-8-12-12-36-14-48-4ZM274 372c16 6 36 6 52 0-8 12-44 12-52 0Z" />
          <Path opacity={0.35} d="M249 405c15 16 33 27 51 27s36-11 51-27l5 66-56 42-56-42Z" />
          <Path d="m244 438 56 52-34 50-36-78Zm112 0-56 52 34 50 36-78Z" />
          <Path d="m300 506-36-18v44l36-14 36 14v-44Z" />
          <Path opacity={0.75} d="M228 458c-30 20-86 32-122 60-42 34-58 110-66 242h232l-62-150 28-12-36-30Zm144 0c30 20 86 32 122 60 42 34 58 110 66 242H328l62-150-28-12 36-30ZM284 536l16-12 16 12 20 224h-72Z" />
        </G>
      </Svg>
    </View>
  );
}
