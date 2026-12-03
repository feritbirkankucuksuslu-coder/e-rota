import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

/** e-rota logosu: konum iğnesi içinde şimşek (demodaki SVG). */
export function Logo({ size = 42 }: { size?: number }) {
  return (
    <View aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <LinearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#22d3ee" />
            <Stop offset="1" stopColor="#4ade80" />
          </LinearGradient>
        </Defs>
        <Path d="M24 3C14 3 7 10 7 19c0 12 17 26 17 26s17-14 17-26C41 10 34 3 24 3Z" fill="none" stroke="url(#lg)" strokeWidth={2.6} strokeLinejoin="round" />
        <Path d="M27 9 16 23h7l-2 12 12-16h-8Z" fill="url(#lg)" />
      </Svg>
    </View>
  );
}
