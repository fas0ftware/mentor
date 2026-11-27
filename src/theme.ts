// Easy on the eyes: no pure black or white, warm text, low-contrast lines, one calm accent
// (sage) and one warm one (amber) for "now". Text and accents keep at least 4.5:1 against the
// background and panels in both themes; the faint grey (past times) keeps 3:1.
import { useColorScheme } from 'react-native';
import type { Priority } from './lib/iris';

const dark = {
  isDark: true,
  bg: '#15171C',
  panel: '#1D2027',
  raised: '#242832',
  text: '#E9E4DA',
  muted: '#A09B90',
  faint: '#7A766E',
  line: '#2C3039',
  accent: '#8CC0A8',
  accentText: '#15171C',
  now: '#E8B86D',
  nowSoft: '#3A3226',
  code: '#191B20',
  warn: '#E8B86D',
  bad: '#E59A8E',
  good: '#8CC0A8',
  prio: { min: '#7D7A73', low: '#8CC0A8', default: '#94B6DB', high: '#E8B86D', urgent: '#E59A8E' } as Record<Priority, string>,
};

const light: typeof dark = {
  isDark: false,
  bg: '#F5F1E8',
  panel: '#FBF8F2',
  raised: '#FFFFFF',
  text: '#2E2C28',
  muted: '#6F6A60',
  faint: '#8E887C',
  line: '#E5DFD2',
  accent: '#356E58',
  accentText: '#FBF8F2',
  now: '#8F5714',
  nowSoft: '#F3E6CF',
  code: '#EFEADF',
  warn: '#8F5714',
  bad: '#B5473A',
  good: '#356E58',
  prio: { min: '#8C877C', low: '#356E58', default: '#4B6F9A', high: '#8F5714', urgent: '#B5473A' },
};

export type Colors = typeof dark;

export function useColors(pref: 'system' | 'dark' | 'light' = 'system'): Colors {
  const system = useColorScheme();
  const isDark = pref === 'system' ? system !== 'light' : pref === 'dark';
  return isDark ? dark : light;
}

export const mono = 'monospace';

export const type = {
  hero: { fontSize: 30, fontWeight: '700' as const, lineHeight: 36 },
  h1: { fontSize: 24, fontWeight: '700' as const, lineHeight: 30 },
  h2: { fontSize: 18, fontWeight: '600' as const, lineHeight: 24 },
  body: { fontSize: 16, lineHeight: 24 },
  small: { fontSize: 14, lineHeight: 20 },
  tiny: { fontSize: 12, lineHeight: 16 },
};
