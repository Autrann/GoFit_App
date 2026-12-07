import { TextStyle } from 'react-native';

export interface MinimalPalette {
  bg: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  accentText: string;
  info: string;
  infoSoft: string;
  danger: string;
  dangerSoft: string;
}

export const minimalDarkPalette: MinimalPalette = {
  bg: '#0B0C0E',
  surface: '#14161A',
  surfaceElevated: '#1C1F26',
  border: '#262A33',
  borderSubtle: 'rgba(255, 255, 255, 0.06)',
  textPrimary: '#F5F7FA',
  textSecondary: '#949BA8',
  textTertiary: '#636A78',
  accent: '#A3E635',
  accentSoft: 'rgba(163, 230, 53, 0.12)',
  accentBorder: 'rgba(163, 230, 53, 0.35)',
  accentText: '#111808',
  info: '#38BDF8',
  infoSoft: 'rgba(56, 189, 248, 0.12)',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.12)',
};

export const minimalLightPalette: MinimalPalette = {
  bg: '#F4F5F7',
  surface: '#FFFFFF',
  surfaceElevated: '#EEF0F4',
  border: '#DCE0E8',
  borderSubtle: 'rgba(15, 23, 42, 0.06)',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textTertiary: '#94A3B8',
  accent: '#4D7C0F',
  accentSoft: 'rgba(77, 124, 15, 0.10)',
  accentBorder: 'rgba(77, 124, 15, 0.30)',
  accentText: '#FFFFFF',
  info: '#0284C7',
  infoSoft: 'rgba(2, 132, 199, 0.10)',
  danger: '#DC2626',
  dangerSoft: 'rgba(220, 38, 38, 0.10)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radii = {
  sm: 8,
  md: 10,
  lg: 14,
  xl: 18,
  full: 999,
} as const;

export const typography = {
  tabularNums: { fontVariant: ['tabular-nums'] } as TextStyle,
  title: { fontSize: 19, fontWeight: '700', letterSpacing: -0.3 } as TextStyle,
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  } as TextStyle,
  body: { fontSize: 14, fontWeight: '500' } as TextStyle,
  caption: { fontSize: 12, fontWeight: '500' } as TextStyle,
  numberInput: { fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] } as TextStyle,
};

export interface DesignTokens {
  colors: MinimalPalette;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
}

export const createDesignTokens = (isDark: boolean): DesignTokens => ({
  colors: isDark ? minimalDarkPalette : minimalLightPalette,
  spacing,
  radii,
  typography,
});
