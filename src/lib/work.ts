// The work log: what you did and for how long, entered by you, without any clock time. Each entry
// belongs to an area (software, maths, sport, diet, …); the study plan only offers what comes next.
// Pure functions (tested).
import { addDays, type Lesson, type Plan } from './study';

export type Area = 'software' | 'cyber' | 'math' | 'turkish' | 'sport' | 'diet' | 'job' | 'other';
export const AREAS: Area[] = ['software', 'cyber', 'math', 'turkish', 'sport', 'diet', 'job', 'other'];
export const AREA_HUE: Record<Area, string> = { software: 'blue', cyber: 'teal', math: 'violet', turkish: 'pink', sport: 'green', diet: 'orange', job: 'amber', other: 'slate' };

/** `lesson`: the plan's lesson it was for; `done`: that lesson was finished with it; `ok`: the diet was kept. */
export type Work = { id: string; day: string; area: Area; minutes: number; text: string; lesson?: string; done?: boolean; ok?: boolean };
export const MAX_MINUTES = 16 * 60;

const WORDS: [Area, string[]][] = [
  ['cyber', ['siber', 'cyber', 'security']],
  ['software', ['yazılım', 'yazilim', 'software', 'kod', 'code']],
  ['math', ['matematik', 'geometri', 'math', 'geometry']],
  ['turkish', ['türkçe', 'turkce', 'turkish']],
  ['sport', ['spor', 'sport', 'koşu', 'kalistenik', 'run']],
  ['diet', ['sağlık', 'saglik', 'diyet', 'beslenme', 'health', 'diet']],
  ['job', ['freelance', 'iş', 'job', 'work']],
];
export function areaOf(subject: string): Area {
  const s = subject.toLocaleLowerCase('tr');
  return WORDS.find(([, words]) => words.some((w) => s.startsWith(w)))?.[0] ?? 'other';
}

/** Hours and minutes as typed: "1" + "30", "1,5" + "" -> 90. Null when empty, wrong or too long. */
export function typedMinutes(hours: string, minutes: string): number | null {
  const num = (t: string) => (t.trim() === '' ? 0 : /^\d{1,3}([.,]\d{1,2})?$/.test(t.trim()) ? Number(t.trim().replace(',', '.')) : NaN);
  const total = Math.round(num(hours) * 60 + num(minutes));
  return total > 0 && total <= MAX_MINUTES ? total : null;
}

/** What to offer: the area's next unfinished lessons. Sport goes by the day, a diet line only on its own day. */
export function nextLessons(plan: Plan, ticked: Set<string>, area: Area, day: string, n = 3): Lesson[] {
  const out: Lesson[] = [];
  for (const w of plan.weeks) {
    for (const d of w.days) {
      if (area === 'diet' ? d.date !== day : (area === 'sport' || area === 'other') && d.date < day) continue;
      for (const l of d.lessons) if (areaOf(l.subject) === area && !ticked.has(l.id)) out.push(l);
      if (out.length >= n) return out.slice(0, n);
    }
  }
  return out;
}

export function minutesBy(log: Work[], days: string[]): Record<Area, number> {
  const out = Object.fromEntries(AREAS.map((a) => [a, 0])) as Record<Area, number>;
  for (const w of log) if (days.includes(w.day)) out[w.area] += w.minutes;
  return out;
}

/** Monday to Sunday around a day. */
export function weekDays(day: string): string[] {
  const back = (new Date(`${day}T12:00:00`).getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => addDays(day, i - back));
}

/** The plan's minutes per area on those days: what the week's bars are measured against. */
export function planned(plan: Plan, days: string[]): Record<Area, number> {
  const log: Work[] = plan.weeks.flatMap((w) => w.days).flatMap((d) => d.lessons.map((l) => ({ id: l.id, day: d.date, area: areaOf(l.subject), minutes: l.minutes, text: '' })));
  return minutesBy(log, days);
}
