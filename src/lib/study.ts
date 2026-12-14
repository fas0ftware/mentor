// A dated study plan: which lessons on which day, with weekly goals. Written on the computer by a
// planner script (Ders/plan/plan.py) and taken from Iris 0.6 (GET /api/study), or pasted.
// Pure functions (tested); storage, sync and notifications live elsewhere.
//
//   # Hafta 1 · 2026-12-07 · Faz A · temeller      <- a week: number, Monday, title
//   ! Terminalde rahatça dolaşıyorum                <- a goal of that week
//   2026-12-07 Pzt                                  <- a day
//   Yazılım 90 | Terminal ve bash (1/4) | Yazilim/02-terminal.md   <- subject minutes | topic | note file
//
//   @ Karakter: STR 2, DEX 13, CON 5, INT 9, WIS 13, CHA 10   <- the level test's result (Hero tab)
//   @ Sağlık: bırakma 2027-01-01; omad 17:00-18:00; …          <- the Health tab's settings (lib/health.ts)
//
// Lines starting with "//" are comments. A lesson's id is "<date>#<n>" (n-th lesson of that day),
// so a ticked lesson stays ticked when the same plan is taken again.

export type Lesson = { id: string; subject: string; minutes: number; text: string; file: string };
export type StudyDay = { date: string; lessons: Lesson[] };
export type StudyWeek = { no: number; start: string; title: string; goals: string[]; days: StudyDay[] };
export type Plan = { weeks: StudyWeek[]; errors: number[]; base: string; health: string };

const WEEK = /^#\s*(?:Hafta|Week)\s+(\d+)\s*[·|-]\s*(\d{4}-\d{2}-\d{2})\s*(?:[·|-]\s*(.*))?$/i;
const DAY = /^(\d{4}-\d{2}-\d{2})(?:\s+\S+)?$/;
const BASE = /^@\s*(?:Karakter|Seviye testi|Level test|Hero)\s*:\s*(.+)$/i;
const HEALTH = /^@\s*(?:Sağlık|Saglik|Health)\s*:\s*(.+)$/iu;
const LESSON = /^(.+?)\s+(\d{1,3})\s*\|\s*([^|]+?)\s*(?:\|\s*(.+?))?\s*$/;
export const MAX_TEXT = 200000;

const validDate = (s: string) => {
  const d = new Date(`${s}T00:00:00`);
  return !Number.isNaN(d.getTime()) && dateKey(d) === s;
};

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseStudy(input: string): Plan {
  const weeks: StudyWeek[] = [];
  const errors: number[] = [];
  let base = '';
  let health = '';
  let week: StudyWeek | null = null;
  let day: StudyDay | null = null;
  input
    .slice(0, MAX_TEXT)
    .replace(/\r/g, '')
    .split('\n')
    .forEach((raw, i) => {
      const line = raw.trim();
      if (!line || line.startsWith('//')) return;
      let m = BASE.exec(line);
      if (m) {
        if (!base) base = m[1].trim().slice(0, 200);
        return;
      }
      m = HEALTH.exec(line);
      if (m) {
        if (!health) health = m[1].trim().slice(0, 400);
        return;
      }
      m = WEEK.exec(line);
      if (m && validDate(m[2])) {
        week = { no: Number(m[1]), start: m[2], title: (m[3] ?? '').trim(), goals: [], days: [] };
        weeks.push(week);
        day = null;
        return;
      }
      if (line.startsWith('!') && week) {
        const goal = line.slice(1).trim();
        if (goal) week.goals.push(goal.slice(0, 300));
        return;
      }
      m = DAY.exec(line);
      if (m && validDate(m[1])) {
        if (!week) {
          // a plan without week headers: one week per seven days is still fine to show
          week = { no: weeks.length + 1, start: m[1], title: '', goals: [], days: [] };
          weeks.push(week);
        }
        day = { date: m[1], lessons: [] };
        week.days.push(day);
        return;
      }
      m = LESSON.exec(line);
      if (m && day) {
        const minutes = Number(m[2]);
        if (minutes > 0 && minutes <= 600) {
          day.lessons.push({
            id: `${day.date}#${day.lessons.length}`,
            subject: m[1].trim().slice(0, 40),
            minutes,
            text: m[3].trim().slice(0, 300),
            file: (m[4] ?? '').trim().slice(0, 200),
          });
          return;
        }
      }
      errors.push(i + 1);
    });
  return { weeks, errors, base, health };
}

// The level test's result in the plan becomes the Hero tab's starting values, unless they were typed
// by hand: `stored` is what the phone has, `fromPlan` what an earlier plan set. A retest in a newer
// plan replaces an earlier plan's values; a hand-typed value is never overwritten.
export function adoptBase(planBase: string, stored: string, fromPlan: string): string | null {
  if (!planBase || planBase === stored) return null;
  return !stored.trim() || stored === fromPlan ? planBase : null;
}

export function findDay(plan: Plan, date: string): { week: StudyWeek; day: StudyDay } | null {
  for (const week of plan.weeks) for (const day of week.days) if (day.date === date) return { week, day };
  return null;
}

// The week a date falls in (by its Monday), even on a day with no lessons.
export function findWeek(plan: Plan, date: string): StudyWeek | null {
  let found: StudyWeek | null = null;
  for (const w of plan.weeks) if (w.start <= date) found = w;
  if (!found) return null;
  const last = found.days[found.days.length - 1]?.date ?? found.start;
  return date <= last || daysBetween(found.start, date) < 7 ? found : null;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((new Date(`${b}T12:00:00`).getTime() - new Date(`${a}T12:00:00`).getTime()) / 86400000);
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

export const firstDay = (plan: Plan) => plan.weeks[0]?.days[0]?.date ?? '';
export const lastDay = (plan: Plan) => {
  const w = plan.weeks[plan.weeks.length - 1];
  return w?.days[w.days.length - 1]?.date ?? '';
};

export type SubjectProgress = { subject: string; done: number; due: number; total: number; minutesDone: number };

// For each subject: lessons ticked, lessons due up to and including `today`, and all lessons.
export function progress(plan: Plan, ticked: Set<string>, today: string): SubjectProgress[] {
  const by = new Map<string, SubjectProgress>();
  for (const w of plan.weeks)
    for (const d of w.days)
      for (const l of d.lessons) {
        const p = by.get(l.subject) ?? { subject: l.subject, done: 0, due: 0, total: 0, minutesDone: 0 };
        p.total += 1;
        if (d.date <= today) p.due += 1;
        if (ticked.has(l.id)) {
          p.done += 1;
          p.minutesDone += l.minutes;
        }
        by.set(l.subject, p);
      }
  return [...by.values()].sort((a, b) => b.total - a.total);
}

// Days in a row, ending today (or yesterday, if today is not finished yet), on which every lesson was
// ticked. Days with no lessons neither break nor extend the run.
export function streak(plan: Plan, ticked: Set<string>, today: string): number {
  const days = new Map<string, Lesson[]>();
  for (const w of plan.weeks) for (const d of w.days) days.set(d.date, d.lessons);
  const complete = (date: string) => (days.get(date) ?? []).every((l) => ticked.has(l.id));
  let date = today;
  if (!complete(date)) date = addDays(date, -1);
  let n = 0;
  for (let guard = 0; guard < 400; guard++, date = addDays(date, -1)) {
    if (date < firstDay(plan)) break;
    const lessons = days.get(date) ?? [];
    if (!lessons.length) continue;
    if (!complete(date)) break;
    n += 1;
  }
  return n;
}

// Lessons from earlier days of this week that are not ticked yet: something to catch up on.
export function behind(plan: Plan, ticked: Set<string>, today: string): Lesson[] {
  const week = findWeek(plan, today);
  if (!week) return [];
  return week.days.filter((d) => d.date < today).flatMap((d) => d.lessons.filter((l) => !ticked.has(l.id)));
}

export const totalMinutes = (lessons: Lesson[]) => lessons.reduce((t, l) => t + l.minutes, 0);

// The morning notification for one day: "Yazılım 90 dk · Terminal ve bash (1/4)" per line.
export function dayText(day: StudyDay, s: { studyTitle: (min: number) => string; minutes: (m: number) => string }) {
  const lines = day.lessons.map((l) => `${l.subject} ${s.minutes(l.minutes)} · ${l.text}`);
  return { title: s.studyTitle(totalMinutes(day.lessons)), body: lines.join('\n') };
}

// Ticks: kept per lesson id, for the whole plan (a few hundred ids at most).
export function toggle(ticked: string[], id: string): string[] {
  return ticked.includes(id) ? ticked.filter((x) => x !== id) : [...ticked, id];
}
