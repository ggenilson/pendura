/**
 * "Road at night" (PENDURA.md §6). Deep asphalt surfaces, an amber accent like an indicator
 * light, teal for success and a soft red for serious mistakes. The light theme keeps the same
 * roles with WCAG AA contrast on its warm paper background.
 *
 * `accent` fills surfaces (buttons, rings); `accentText` is the accent when it has to be read
 * as text on the background.
 */
export const Colors = {
  dark: {
    bg: '#0B0F14',
    surface: '#141A21',
    surfaceRaised: '#1B232C',
    surfaceSunken: '#0F141A',
    border: '#26303B',
    borderStrong: '#34404D',
    text: '#F2F5F7',
    textMuted: '#A3ADB6',
    textFaint: '#6B7682',
    accent: '#F5B93D',
    accentPressed: '#E0A52B',
    accentText: '#F5B93D',
    accentSoft: 'rgba(245, 185, 61, 0.12)',
    onAccent: '#0B0F14',
    success: '#5FD3B5',
    successSoft: 'rgba(95, 211, 181, 0.12)',
    danger: '#FF8A7A',
    dangerSoft: 'rgba(255, 138, 122, 0.12)',
    warning: '#FFB86B',
    warningSoft: 'rgba(255, 184, 107, 0.12)',
    info: '#8FB8FF',
    infoSoft: 'rgba(143, 184, 255, 0.12)',
    lane: 'rgba(242, 245, 247, 0.07)',
    overlay: 'rgba(5, 8, 11, 0.72)',
    glow: '#F5B93D',
  },
  light: {
    bg: '#F7F5F0',
    surface: '#FFFFFF',
    surfaceRaised: '#FFFFFF',
    surfaceSunken: '#EFECE5',
    border: '#E4DFD4',
    borderStrong: '#D3CCBE',
    text: '#14181D',
    textMuted: '#5A636D',
    textFaint: '#868D95',
    accent: '#C98A0E',
    accentPressed: '#B07807',
    accentText: '#8A5A00',
    accentSoft: 'rgba(201, 138, 14, 0.12)',
    onAccent: '#1A1306',
    success: '#11806A',
    successSoft: 'rgba(17, 128, 106, 0.10)',
    danger: '#C2412F',
    dangerSoft: 'rgba(194, 65, 47, 0.10)',
    warning: '#A85A00',
    warningSoft: 'rgba(168, 90, 0, 0.10)',
    info: '#2F63C8',
    infoSoft: 'rgba(47, 99, 200, 0.10)',
    lane: 'rgba(20, 24, 29, 0.06)',
    overlay: 'rgba(20, 24, 29, 0.45)',
    glow: '#C98A0E',
  },
} as const;

export type ColorScheme = keyof typeof Colors;

export type ThemeColors = { [K in keyof (typeof Colors)['dark']]: string };

export type ThemeColor = keyof ThemeColors;

/** Drive Mode is always pitch black, whatever the theme (§6.7). */
export const DriveColors = {
  bg: '#000000',
  text: '#FFFFFF',
  textMuted: '#9AA4AE',
  accent: '#F5B93D',
  danger: '#FF8A7A',
  warning: '#FFB86B',
  surface: '#111418',
} as const;

/**
 * Space Grotesk for headings and numbers, Inter for body (§6.3). Loaded at runtime with
 * expo-font under these exact names; pick the weight with the family, never `fontWeight`.
 */
export const Font = {
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_500Medium',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
} as const;

/** 4 pt grid. */
export const Space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

/** Side margins of every screen. */
export const Gutter = 20;

export const Radius = {
  button: 12,
  card: 16,
  sheet: 24,
  chip: 999,
} as const;

/** Apple HIG minimum; Tutor Mode uses the larger one (§2). */
export const MinTouch = 44;
export const TutorTouch = 56;

/** Spring used for screen-level motion (§6.5). */
export const Spring = { damping: 18, stiffness: 180 } as const;

/** Spring for small things under the finger. */
export const PressSpring = { damping: 18, stiffness: 320, mass: 0.6 } as const;
