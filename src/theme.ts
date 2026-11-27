import { useColorScheme } from 'react-native';
import type { Priority } from './lib/iris';

const light = {
  bg: '#F6F7F9', panel: '#FFFFFF', text: '#1B1F24', muted: '#6A737D', line: '#E3E6EA',
  accent: '#1B64BE', accentText: '#FFFFFF', code: '#EEF1F4', warn: '#B7700A', bad: '#C42B2B',
  prio: { min: '#8B949E', low: '#2F7D4F', default: '#3B6FD4', high: '#C4520F', urgent: '#C42B2B' } as Record<Priority, string>,
};

const dark: typeof light = {
  bg: '#0F1115', panel: '#171A21', text: '#E6E8EB', muted: '#8B949E', line: '#262B34',
  accent: '#6AABF1', accentText: '#0F1115', code: '#0F1115', warn: '#F5B041', bad: '#FF6B6B',
  prio: { min: '#8B949E', low: '#4CC27A', default: '#7AA2FF', high: '#F08A4B', urgent: '#FF5C5C' },
};

export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

export const mono = 'monospace';
