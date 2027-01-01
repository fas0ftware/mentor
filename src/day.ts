// Which day is it? With a schedule counted from waking, the day lasts until the next "I'm up";
// otherwise it is the date. Screens, ticks and notifications all ask here.
import { dayKey, parseSchedule } from './lib/schedule';
import * as store from './lib/store';
import { planText } from './lib/tasks';
import { deviceStrings } from './lib/i18n';
import { findDay, parseStudy } from './lib/study';
import { isAwake, usesWake, wakeUp, withoutClock, type Wake } from './lib/wake';
import { announceDay, applySchedule, applyStudy, schedulePlan } from './notifications';

export const scheduleItems = () => parseSchedule(store.getActiveSchedule()).items;

export function activeDay(now = Date.now()): string {
  const w = store.getWake();
  return usesWake(scheduleItems()) && isAwake(w, now) ? w.day : dayKey(new Date(now));
}

/** Set every reminder again from what is stored. */
export async function reapplyAll(): Promise<number> {
  const prefs = store.getPrefs(), items = scheduleItems();
  const n = await applySchedule(items, { on: prefs.scheduleOn, hourly: prefs.hourly, lead: prefs.lead });
  if (withoutClock(store.getActiveSchedule(), items)) await schedulePlan(null, undefined);
  await applyStudy(parseStudy(store.getStudyText()));
  return n;
}

/** "I'm up": the day begins at `at`, its reminders are set, its lessons and open tasks are told. */
export async function startDay(at = Date.now()): Promise<Wake> {
  const w = wakeUp(at, store.getWake());
  store.setWake(w);
  try {
    await reapplyAll();
    const plan = store.getPairing() ? planText(store.getTasks(), deviceStrings()) : null;
    await announceDay(findDay(parseStudy(store.getStudyText()), w.day)?.day ?? null, plan);
  } catch (e) {
    console.warn('reminders', e); // the day has begun all the same
  }
  return w;
}

/** The waking was earlier or later than that; the rest of the day moves with it. */
export async function moveDay(minutes: number): Promise<Wake | null> {
  const w = store.getWake();
  if (!w) return null;
  const next = { ...w, at: Math.min(Date.now(), w.at + minutes * 60000) };
  store.setWake(next);
  await reapplyAll().catch((e) => console.warn('reminders', e));
  return next;
}
