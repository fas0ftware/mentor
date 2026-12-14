// FA Software black & white theme, light and dark, with colour where it means something (0.9):
// the hero and its stats, the streak's fire, garden days, priorities, health and good/warn/bad. "System" (the
// default) follows the phone's setting; the choice is kept in the app's settings (store.Prefs.theme)
// and can be switched from the tab bar on every screen. States never rely on colour alone: each one
// also has its own text, sign or mark (priority names, "✓", "now" labels). Text keeps at least 4.5:1
// against the background and panels in both themes; the faint grey (past times) keeps 3:1.
import { useColorScheme } from 'react-native';
import type { Priority } from './lib/iris';

const dark = {
  isDark: true,
  bg: '#000000',
  panel: '#0E0E0E',
  raised: '#1A1A1A',
  text: '#FFFFFF',
  muted: '#B5B5B5',
  faint: '#8A8A8A',
  line: '#2E2E2E',
  accent: '#FFFFFF',
  accentText: '#000000',
  now: '#FFFFFF',
  nowSoft: '#1A1A1A',
  code: '#141414',
  warn: '#FFD166',
  bad: '#FF6B6B',
  good: '#4ADE80',
  prio: { min: '#8A8A8A', low: '#CBD5E1', default: '#60A5FA', high: '#FF9F43', urgent: '#FF6B6B' } as Record<Priority, string>,
};

const light: typeof dark = {
  isDark: false,
  bg: '#FFFFFF',
  panel: '#F5F5F5',
  raised: '#FFFFFF',
  text: '#000000',
  muted: '#4A4A4A',
  faint: '#767676',
  line: '#D4D4D4',
  accent: '#000000',
  accentText: '#FFFFFF',
  now: '#000000',
  nowSoft: '#EBEBEB',
  code: '#EBEBEB',
  warn: '#8A5A00',
  bad: '#C62828',
  good: '#1B7F3B',
  prio: { min: '#767676', low: '#475569', default: '#1D4ED8', high: '#B34700', urgent: '#C62828' },
};

// Colour where colour means something: the buttons, the meters and the findings. The theme itself
// stays black & white; these are bright on black (black text on them) and deep on white (white text),
// each with at least 4.5:1 against its own text.
export const PALETTE = {
  red: { dark: '#FF6B6B', light: '#C62828' },
  orange: { dark: '#FF9F43', light: '#B34700' },
  amber: { dark: '#FFD166', light: '#8A5A00' },
  green: { dark: '#4ADE80', light: '#1B7F3B' },
  teal: { dark: '#2DD4BF', light: '#0F766E' },
  blue: { dark: '#60A5FA', light: '#1D4ED8' },
  indigo: { dark: '#818CF8', light: '#4338CA' },
  violet: { dark: '#C084FC', light: '#7E22CE' },
  pink: { dark: '#F472B6', light: '#BE185D' },
  slate: { dark: '#CBD5E1', light: '#475569' },
} as const;
export type Hue = keyof typeof PALETTE;

/** The fill for a colour name in the current mode, and the text that goes on it. */
export function hue(c: { isDark: boolean }, name: string): { fill: string; on: string } {
  const p = PALETTE[(name in PALETTE ? name : 'slate') as Hue];
  return c.isDark ? { fill: p.dark, on: '#000000' } : { fill: p.light, on: '#FFFFFF' };
}

export type Colors = typeof dark;

/** The colours for the saved preference; "system" follows the phone's light/dark setting. */
export function useColors(pref: 'system' | 'dark' | 'light' = 'system'): Colors {
  const scheme = useColorScheme();
  if (pref === 'system') return scheme === 'light' ? light : dark;
  return pref === 'light' ? light : dark;
}

// Poppins for text and headings, JetBrains Mono for labels, code and data. The font files are in
// assets/fonts (SIL Open Font License) and built into the app by the expo-font plugin (app.json);
// on Android a font is named after its file.
export const sans = 'Poppins_400Regular';
export const sansMedium = 'Poppins_500Medium';
export const sansSemiBold = 'Poppins_600SemiBold';
export const sansBold = 'Poppins_700Bold';
export const mono = 'JetBrainsMono_400Regular';
export const monoMedium = 'JetBrainsMono_500Medium';

export const type = {
  hero: { fontSize: 30, lineHeight: 38, fontFamily: sansBold },
  h1: { fontSize: 24, lineHeight: 32, fontFamily: sansBold },
  h2: { fontSize: 16, lineHeight: 24, fontFamily: sansSemiBold },
  body: { fontSize: 16, lineHeight: 24, fontFamily: sans },
  small: { fontSize: 14, lineHeight: 20, fontFamily: sans },
  tiny: { fontSize: 12, lineHeight: 16, fontFamily: monoMedium, letterSpacing: 1 },
};
