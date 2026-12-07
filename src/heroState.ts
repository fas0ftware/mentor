// The character from what the phone keeps, and a tiny "something was ticked" signal so the Today
// strip, the Hero tab and the level-up window update at once.
import { useEffect, useState } from 'react';
import { dayKey } from './lib/schedule';
import { hero, parseBase, type Hero } from './lib/hero';
import * as store from './lib/store';
import { parseStudy } from './lib/study';

const listeners = new Set<() => void>();
export function heroChanged() {
  for (const fn of listeners) fn();
}

export function currentHero(now = new Date()): Hero {
  const text = store.getStudyText();
  const plan = text ? parseStudy(text) : null;
  return hero({
    today: dayKey(now),
    checkCounts: store.getCheckCounts(),
    studyTicks: store.getStudyTicks(),
    plan,
    garden: store.getGarden(),
    base: parseBase(store.getHeroBase()).base,
  });
}

export function useHero(): Hero {
  const [h, setH] = useState(currentHero);
  useEffect(() => {
    const fn = () => setH(currentHero());
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return h;
}
