import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, font, radius, space } from '../theme';
import { Logo } from './Logo';

export function Header({ subtitle }: { subtitle?: string }) {
  return (
    <View style={s.header}>
      <View style={s.brand}>
        <Logo size={40} />
        <View>
          <Text style={s.h1}>
            e<Text style={{ color: colors.cyan }}>-</Text>rota
          </Text>
          <Text style={s.tagline}>{subtitle ?? 'şarjını planla, yola odaklan'}</Text>
        </View>
      </View>
      <Text style={s.badge} accessibilityLabel="Beta sürüm">
        BETA
      </Text>
    </View>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  return (
    <ScrollView contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Card({ children, style, tone }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'bad' | 'hero' }) {
  return <View style={[s.card, tone === 'bad' && s.cardBad, tone === 'hero' && s.cardHero, style]}>{children}</View>;
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={s.title}>{children}</Text>;
}

export function Label({ children, value }: { children: ReactNode; value?: string }) {
  return (
    <View style={s.labelRow}>
      <Text style={s.label}>{children}</Text>
      {value !== undefined && <Text style={s.labelValue}>{value}</Text>}
    </View>
  );
}

export function Body({ children, muted, style }: { children: ReactNode; muted?: boolean; style?: StyleProp<any> }) {
  return <Text style={[s.body, muted && { color: colors.muted }, style]}>{children}</Text>;
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  accessibilityHint,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost';
  disabled?: boolean;
  accessibilityHint?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityHint={accessibilityHint}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.btn, kind === 'ghost' && s.btnGhost, (pressed || disabled) && { opacity: disabled ? 0.45 : 0.8 }]}
    >
      <Text style={[s.btnText, kind === 'ghost' && { color: colors.cyan }]}>{title}</Text>
    </Pressable>
  );
}

/** Sayısal değer için − / + düğmeli seçici (kaydırıcı kütüphanesi gerektirmez). */
export function Stepper({
  label,
  value,
  onChange,
  min,
  max,
  step,
  unit,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  unit: string;
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <View style={s.stepperWrap}>
      <Label>{label}</Label>
      <View style={s.stepper}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label} azalt`} onPress={() => set(value - step)} style={s.stepBtn} disabled={value <= min}>
          <Text style={[s.stepSign, value <= min && { opacity: 0.35 }]}>−</Text>
        </Pressable>
        <Text style={s.stepValue} accessibilityLabel={`${label}: ${value} ${unit}`}>
          {unit === '%' ? `%${value}` : `${value} ${unit}`}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label} artır`} onPress={() => set(value + step)} style={s.stepBtn} disabled={value >= max}>
          <Text style={[s.stepSign, value >= max && { opacity: 0.35 }]}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  return (
    <View style={s.segmented} accessibilityRole="tablist">
      {options.map((o) => (
        <Pressable
          key={o.key}
          accessibilityRole="tab"
          accessibilityState={{ selected: o.key === value }}
          onPress={() => onChange(o.key)}
          style={[s.segment, o.key === value && s.segmentOn]}
        >
          <Text style={[s.segmentText, o.key === value && { color: colors.ink }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Chip({ label, onPress, on }: { label: string; onPress: () => void; on?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress} style={[s.chip, on && s.chipOn]}>
      <Text style={[s.chipText, on && { color: colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Warn({ children }: { children: ReactNode }) {
  return (
    <View style={s.warn} accessibilityRole="alert">
      <Text style={s.warnText}>{children}</Text>
    </View>
  );
}

export function Pill({ children, tone = 'amber' }: { children: ReactNode; tone?: 'amber' | 'cyan' | 'red' }) {
  const c = tone === 'amber' ? colors.amber : tone === 'red' ? colors.red : colors.cyan;
  return <Text style={[s.pill, { color: c, borderColor: c }]}>{children}</Text>;
}

/** Planın her yerde görünen standart uyarısı. */
export function PlanDisclaimer({ estimated }: { estimated: boolean }) {
  return (
    <Warn>
      <Text style={{ fontWeight: '700' }}>Beta, tahmini plan. </Text>
      {estimated ? 'Araç verileri doğrulanmamıştır (tahmini). ' : ''}
      Rüzgâr, yağış ve trafik hesaba katılmaz. İstasyonlar arızalı, dolu ya da kapalı olabilir; yedek istasyonu ve
      şarj yüzdenizi yolda takip edin. Uzun yolda yaklaşık her 2 saatte mola verin.
    </Warn>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.l,
    paddingVertical: space.m,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  h1: { color: colors.text, fontSize: font.title, fontWeight: '700', letterSpacing: -0.5 },
  tagline: { color: colors.muted, fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', marginTop: 2 },
  badge: {
    color: colors.amber,
    fontSize: 11,
    letterSpacing: 2,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.45)',
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  screen: { padding: space.l, gap: space.m, paddingBottom: 40 },
  card: {
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: space.l,
    gap: space.s,
  },
  cardBad: { borderColor: colors.badLine },
  cardHero: { backgroundColor: 'rgba(20, 60, 70, 0.55)' },
  title: { color: colors.text, fontSize: 18, fontWeight: '700' },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.s },
  label: { color: colors.muted, fontSize: font.label, letterSpacing: 0.8, textTransform: 'uppercase' },
  labelValue: { color: colors.cyan, fontWeight: '700', fontSize: font.label },
  body: { color: colors.text, fontSize: font.body, lineHeight: 20 },
  btn: {
    backgroundColor: colors.cyan,
    borderRadius: radius.input,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: space.s,
  },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.line },
  btnText: { color: colors.ink, fontWeight: '800', fontSize: 15 },
  stepperWrap: { flex: 1, minWidth: 140 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.input,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.input,
    marginTop: 5,
  },
  stepBtn: { paddingHorizontal: 16, paddingVertical: 8 },
  stepSign: { color: colors.cyan, fontSize: 22, fontWeight: '700' },
  stepValue: { color: colors.text, fontSize: 16, fontWeight: '700' },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.input,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 3,
  },
  segment: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 9 },
  segmentOn: { backgroundColor: colors.cyan },
  segmentText: { color: colors.text, fontWeight: '700' },
  chip: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: colors.input,
  },
  chipOn: { backgroundColor: colors.cyan, borderColor: colors.cyan },
  chipText: { color: colors.text, fontSize: 13 },
  warn: {
    backgroundColor: colors.warnBg,
    borderColor: colors.warnLine,
    borderWidth: 1,
    borderRadius: 14,
    padding: space.m,
  },
  warnText: { color: colors.warnText, fontSize: 12, lineHeight: 18 },
  pill: {
    fontSize: 10,
    letterSpacing: 1.2,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: 'flex-start',
    overflow: 'hidden',
  },
});
