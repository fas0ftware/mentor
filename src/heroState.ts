// The character from what the phone keeps, and a tiny "something was ticked" signal so the Today
// strip, the Hero tab and the level-up window update at once.
import { useEffect, useState } from 'react';
import { activeDay } from './day';
import { hero, parseBase, type Hero } from './lib/hero';
import type { Look } from './screens/Avatar';
import * as store from './lib/store';
import { adoptBase, parseStudy } from './lib/study';
import { healthXp, parseHealth, smoking, type HealthSettings } from './lib/health';

/** The health settings: the plan's "@ Sağlık:" line, then what was typed in the Health tab on top. */
export function currentHealth(planText = store.getStudyText()): HealthSettings {
  const fromPlan = parseHealth(planText ? parseStudy(planText).health : '').settings;
  return parseHealth(store.getHealthText(), fromPlan).settings;
}

const listeners = new Set<() => void>();
export function onChanged(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function heroChanged() {
  for (const fn of listeners) fn();
}

// A plan's "@ Karakter:" line (the level test's result) becomes the starting values, unless the
// values here were typed by hand. Returns true when something changed.
export function takePlanBase(planText: string): boolean {
  const next = adoptBase(parseStudy(planText).base, store.getHeroBase(), store.getHeroBaseFromPlan());
  if (next === null) return false;
  store.setHeroBase(next);
  store.setHeroBaseFromPlan(next);
  heroChanged();
  return true;
}

export function currentHero(now = new Date()): Hero {
  const text = store.getStudyText();
  const plan = text ? parseStudy(text) : null;
  return hero({
    today: activeDay(now.getTime()),
    checkCounts: store.getCheckCounts(),
    studyTicks: store.getStudyTicks(),
    plan,
    work: store.getWork(),
    garden: store.getGarden(),
    base: parseBase(store.getHeroBase()).base,
    health: healthXp(smoking(currentHealth(text), store.getSlips(), now.getTime()), store.getCravings()),
  });
}

export function useHero(): Hero {
  const [h, setH] = useState(currentHero);
  useEffect(() => {
    return onChanged(() => setH(currentHero()));
  }, []);
  return h;
}

export function lookOf(h: Hero): Look {
  return { key: h.cls.key, main: h.cls.main, second: h.cls.second, tier: h.cls.tier, fitness: h.fitness, streak: h.streak, tired: h.tired };
}
