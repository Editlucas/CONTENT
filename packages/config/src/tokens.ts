/**
 * Design tokens do CONTENT OS — fonte única para web (Tailwind/CSS vars) e mobile (StyleSheet).
 * Dark mode é o tema padrão. Alterações aqui se propagam para todos os apps.
 */
export const palette = {
  graphite: '#101114',
  graphite900: '#0B0C0E',
  surface: '#20232A',
  surfaceRaised: '#272B33',
  surfaceSunken: '#17191E',
  border: '#2E323B',
  borderStrong: '#3A3F4A',
  white: '#FFFFFF',
  textMuted: '#9AA0AC',
  textSubtle: '#6B7280',
  lime: '#B8F52B',
  limeHover: '#C8FA55',
  limeMuted: '#B8F52B1F',
  onLime: '#101114',
  danger: '#F2555A',
  warning: '#F5B82B',
  info: '#5AA9F5',
  success: '#B8F52B',
} as const;

export const lightPalette = {
  background: '#F7F7F5',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  surfaceSunken: '#EFEFEC',
  border: '#E3E3DF',
  text: '#101114',
  textMuted: '#5B606B',
  accent: '#5E8C00',
} as const;

export const radius = { sm: 8, md: 12, lg: 18, xl: 24, '2xl': 32, full: 9999 } as const;

export const spacing = { 0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64 } as const;

export const typography = {
  family: { sans: 'Geist', display: 'Montserrat', mono: 'Geist Mono' },
  size: { xs: 12, sm: 14, base: 15, lg: 17, xl: 20, '2xl': 24, '3xl': 30, '4xl': 38 },
  weight: { regular: '400', medium: '500', semibold: '600', bold: '700' },
} as const;

export const motion = {
  duration: { fast: 150, base: 300, slow: 450 },
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
} as const;

export const tokens = { palette, lightPalette, radius, spacing, typography, motion } as const;
export type Tokens = typeof tokens;
