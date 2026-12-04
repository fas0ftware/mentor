// The cyber look (0.6, the same as the computer tools): a night background, neon mint accent,
// amber for "now", monospace headings, sharp corners. Dark unless "light" is picked in Settings. Text and accents keep at least 4.5:1 against the
// background and panels in both themes; the faint grey (past times) keeps 3:1.
import type { Priority } from './lib/iris';

const dark = {
  isDark: true,
  bg: '#04080D',
  panel: '#0A121B',
  raised: '#0F1A26',
  text: '#DCECF7',
  muted: '#8AA1B4',
  faint: '#63798B',
  line: '#1A2B3C',
  accent: '#4DFFB0',
  accentText: '#03070B',
  now: '#FFB547',
  nowSoft: '#2A2111',
  code: '#070D14',
  warn: '#FFB547',
  bad: '#FF6B7A',
  good: '#4DFFB0',
  prio: { min: '#63798B', low: '#4DFFB0', default: '#5CC8FF', high: '#FFB547', urgent: '#FF6B7A' } as Record<Priority, string>,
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
  return pref === 'light' ? light : dark;
}

export const mono = 'monospace';

export const type = {
  hero: { fontSize: 30, fontWeight: '700' as const, lineHeight: 36 },
  h1: { fontSize: 22, fontWeight: '700' as const, lineHeight: 28, fontFamily: mono, letterSpacing: 2 },
  h2: { fontSize: 15, fontWeight: '700' as const, lineHeight: 22, fontFamily: mono, letterSpacing: 1.5 },
  body: { fontSize: 16, lineHeight: 24 },
  small: { fontSize: 14, lineHeight: 20 },
  tiny: { fontSize: 12, lineHeight: 16, fontFamily: mono, letterSpacing: 1 },
};
