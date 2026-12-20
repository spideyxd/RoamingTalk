import { Platform } from 'react-native';

/** Brand palette supplied by the product owner. */
export const palette = {
  ink: '#0f1b2d',
  ink2: '#1d2b42',
  paper: '#f7f5ef',
  surface: '#ffffff',
  line: '#e4dfd2',
  muted: '#6b6f78',
  chip: '#d4af37',
  chipDark: '#9c7a1f',
  chipLight: '#f5e7b5',
  signal: '#0e7c66',
  signalLight: '#dcf2ec',
  danger: '#b3261e',
  dangerLight: '#fbe4e2',
  warn: '#8a5a00',
  warnLight: '#fdf0d2',
} as const;

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  onPrimary: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  onAccentSoft: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warn: string;
  warnSoft: string;
  link: string;
  overlay: string;
}

export const lightColors: ThemeColors = {
  background: palette.paper,
  surface: palette.surface,
  surfaceAlt: '#efebe0',
  text: palette.ink,
  textMuted: palette.muted,
  border: palette.line,
  primary: palette.ink,
  onPrimary: palette.surface,
  accent: palette.chip,
  accentStrong: palette.chipDark,
  accentSoft: palette.chipLight,
  onAccentSoft: '#5c4610',
  success: palette.signal,
  successSoft: palette.signalLight,
  danger: palette.danger,
  dangerSoft: palette.dangerLight,
  warn: palette.warn,
  warnSoft: palette.warnLight,
  link: palette.signal,
  overlay: 'rgba(15, 27, 45, 0.45)',
};

// Dark mode: card bodies use ink / ink-2. Muted text, borders and status hues are
// lightened from the palette so they keep at least 4.5:1 contrast on ink.
export const darkColors: ThemeColors = {
  background: palette.ink,
  surface: palette.ink2,
  surfaceAlt: '#26364f',
  text: palette.paper,
  textMuted: '#a5abb6',
  border: '#33435e',
  primary: palette.chip,
  onPrimary: palette.ink,
  accent: palette.chip,
  accentStrong: palette.chipLight,
  accentSoft: '#3a3220',
  onAccentSoft: palette.chipLight,
  success: '#5cc7ab',
  successSoft: '#163a35',
  danger: '#f2a29b',
  dangerSoft: '#4a2323',
  warn: '#f0c674',
  warnSoft: '#3d3218',
  link: '#5cc7ab',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 } as const;

export const fontFamily = Platform.select({
  ios: { sans: 'System', serif: 'Georgia', mono: 'Menlo' },
  default: { sans: 'sans-serif', serif: 'serif', mono: 'monospace' },
});

export const typography = {
  display: { fontSize: 30, lineHeight: 36, fontWeight: '700' },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700' },
  heading: { fontSize: 19, lineHeight: 25, fontWeight: '700' },
  subheading: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  small: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  smallStrong: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
  price: { fontSize: 22, lineHeight: 26, fontWeight: '800' },
} as const;

export type TypographyVariant = keyof typeof typography;

export const iconSize = { sm: 16, md: 20, lg: 24, xl: 32 } as const;

/** Minimum touch target (WCAG / platform guidelines). */
export const minTouchTarget = 44;

export const maxContentWidth = 720;

export function cardShadow(isDark: boolean) {
  if (isDark) return {};
  return Platform.select({
    ios: { shadowColor: palette.ink, shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
    android: { elevation: 1 },
    default: {},
  });
}
