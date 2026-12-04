/** Onaylanan demo tasarımından (demo/style.css) alınan koyu cam tema. */
export const colors = {
  bg: '#050a14',
  panel: 'rgba(14, 24, 42, 0.78)',
  panelStrong: 'rgba(14, 24, 42, 0.92)',
  input: 'rgba(5, 10, 20, 0.72)',
  line: 'rgba(125, 233, 255, 0.16)',
  text: '#e8f1fb',
  muted: '#8fa3bd',
  cyan: '#22d3ee',
  green: '#4ade80',
  amber: '#fbbf24',
  red: '#fb7185',
  ink: '#04121a',
  silhouette: '#7de9ff',
  warnText: '#d9c690',
  warnBg: 'rgba(251, 191, 36, 0.07)',
  warnLine: 'rgba(251, 191, 36, 0.25)',
  badLine: 'rgba(251, 113, 133, 0.55)',
} as const;

export const radius = { card: 18, input: 11, pill: 99 } as const;
export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24 } as const;
export const font = { label: 11, body: 14, title: 24, big: 21 } as const;
