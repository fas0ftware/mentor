// A day that starts when you get up, not at a clock time. A schedule line may say "+1:30" (an hour and
// a half after waking); "I'm up" fixes the moment, and every such line becomes a clock time from it.
// Pure functions (tested). The day goes on past midnight until the next waking.
import { dayKey, type Item, sortItems, weekday } from './schedule';

export type Wake = { day: string; at: number }; // the date whose lessons and ticks these are; the moment (ms)
const HOUR = 3600000;
/** After this long without a new waking the day counts as over. */
export const AWAKE = 20 * HOUR;
/** Up again sooner than this is the same day (a broken night, a nap), not the next one. */
export const SAME_DAY = 10 * HOUR;

export const usesWake = (items: Item[]) => items.some((i) => i.rel);
/** A schedule of comments only says: no clock times at all. Nothing is announced at a fixed hour then. */
export const withoutClock = (text: string, items: Item[]) => usesWake(items) || (text.trim() !== '' && !items.length);
export const isAwake = (w: Wake | null, now: number): w is Wake => !!w && now >= w.at && now - w.at < AWAKE;

const nextDay = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + 1));
};

/** Up at `at`. Every real waking gets a date of its own, also when two fall on one calendar date. */
export function wakeUp(at: number, last: Wake | null): Wake {
  if (last && at - last.at < SAME_DAY) return { day: last.day, at };
  const today = dayKey(new Date(at));
  return { day: last && today <= last.day ? nextDay(last.day) : today, at };
}

const midnight = (t: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};
/** Minutes since the midnight before the waking: 25:30 is half past one the next night. */
export const minuteOf = (w: Wake, t: number) => Math.floor((t - midnight(w.at)) / 60000);
export const timeOf = (w: Wake, minute: number) => midnight(w.at) + minute * 60000;

/** That day's items as clock minutes, lines with a fixed time among them. */
export function resolve(items: Item[], w: Wake): Item[] {
  const up = minuteOf(w, w.at), day = weekday(new Date(`${w.day}T12:00:00`));
  return sortItems(items.filter((i) => i.days.includes(day)).map((i) => {
    if (i.rel) return { ...i, start: i.start + up, end: i.end === null ? null : i.end + up };
    // a fixed time before the waking belongs to the next morning, if that is still this day
    const late = i.start < up && i.start + 1440 < up + AWAKE / 60000 ? 1440 : 0;
    return { ...i, start: i.start + late, end: i.end === null ? null : i.end + late };
  }));
}

/** When the day's last line after waking begins (going to bed), in minutes; null without such lines. */
export function bedtime(items: Item[], w: Wake): number | null {
  const rel = resolve(items, w).filter((i) => i.rel);
  return rel.length ? rel[rel.length - 1].start : null;
}

/** Asleep, as far as the phone can tell: not up yet, or past bedtime. Nothing should ring then. */
export function isQuiet(items: Item[], w: Wake | null, now: number): boolean {
  if (!usesWake(items)) return false;
  if (!isAwake(w, now)) return true;
  const bed = bedtime(items, w);
  return bed !== null && minuteOf(w, now) >= bed;
}

/** When a day's waking was or, for a day that has none, would be: as on the last known day. */
export function wakeOn(day: string, log: Record<string, number>): number | undefined {
  if (log[day]) return log[day];
  const last = Object.keys(log).sort().pop();
  if (!last) return undefined;
  const days = Math.round((Date.parse(`${day}T12:00:00Z`) - Date.parse(`${last}T12:00:00Z`)) / 86400000);
  return log[last] + days * 86400000;
}
