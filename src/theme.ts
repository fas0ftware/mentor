// FA Software black & white theme: only black, white and grey, light and dark. "System" (the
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
  warn: '#FFFFFF',
  bad: '#FFFFFF',
  good: '#FFFFFF',
  prio: { min: '#6B6B6B', low: '#8A8A8A', default: '#B5B5B5', high: '#FFFFFF', urgent: '#FFFFFF' } as Record<Priority, string>,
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
  warn: '#000000',
  bad: '#000000',
  good: '#000000',
  prio: { min: '#9E9E9E', low: '#767676', default: '#4A4A4A', high: '#000000', urgent: '#000000' },
};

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
