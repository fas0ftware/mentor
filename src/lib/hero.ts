// The character (Mentor 0.7): XP and levels from what you tick, an avatar that changes with the
// streak, and six D&D-style stats that grow with the subjects you study. Pure functions only: the
// screens pass in what the store keeps.
//
// XP: a study lesson gives its minutes (90 dk Yazılım = 90 XP), a ticked program item 10 XP.
// Streak: days in a row with at least one tick. Garden days (and today, until it is over) neither
// break nor extend it. Stats: a base (0 until the level test fills it in) plus one point for every
// few lessons of the subject behind that stat.
import type { Plan } from './study';

export const CHECK_XP = 10;

// Total XP needed to reach `level`: 100, 300, 600, 1000, … (each level 100 more than the last).
export const xpFor = (level: number) => 50 * level * (level + 1);

export function levelOf(xp: number): { level: number; into: number; need: number } {
  let level = 0;
  while (xpFor(level + 1) <= xp && level < 999) level += 1;
  return { level, into: xp - xpFor(level), need: xpFor(level + 1) - xpFor(level) };
}

export type StatKey = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';
export const STATS: StatKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
export const STAT_MAX = 20;

// Which subjects of the study plan feed which stat, and how many lessons make one point.
// CON (discipline) comes from active days instead of a subject.
export const STAT_SOURCES: Record<StatKey, { words: string[]; per: number }> = {
  STR: { words: ['spor', 'sport', 'kalistenik', 'koşu'], per: 6 },
  DEX: { words: ['türkçe', 'turkce', 'turkish'], per: 5 },
  CON: { words: [], per: 5 }, // active days
  INT: { words: ['yazılım', 'yazilim', 'software', 'kod'], per: 5 },
  WIS: { words: ['matematik', 'math', 'geometri'], per: 5 },
  CHA: { words: ['freelance', 'iletişim', 'ingilizce', 'english'], per: 3 },
};

export function statOf(subject: string): StatKey | null {
  const s = subject.toLocaleLowerCase('tr');
  for (const k of STATS) if (STAT_SOURCES[k].words.some((w) => s.includes(w))) return k;
  return null;
}

// "STR 6, INT 3" or one per line ("ZEK 3" in Turkish too): the level test's result.
const ALIASES: Record<string, StatKey> = {
  STR: 'STR', GÜÇ: 'STR', GUC: 'STR',
  DEX: 'DEX', ÇEV: 'DEX', CEV: 'DEX',
  CON: 'CON', DAY: 'CON', DİS: 'CON', DIS: 'CON',
  INT: 'INT', ZEK: 'INT',
  WIS: 'WIS', BİL: 'WIS', BIL: 'WIS',
  CHA: 'CHA', KAR: 'CHA',
};

export function parseBase(text: string): { base: Partial<Record<StatKey, number>>; bad: string[] } {
  const base: Partial<Record<StatKey, number>> = {};
  const bad: string[] = [];
  for (const part of text.split(/[\n,;]+/)) {
    const t = part.trim();
    if (!t) continue;
    const m = /^([A-Za-zÇĞİÖŞÜçğıöşü]{3})[A-Za-zÇĞİÖŞÜçğıöşü]*\s*[:=]?\s*(\d{1,2})$/u.exec(t);
    const key = m ? (ALIASES[m[1].toLocaleUpperCase('tr')] ?? ALIASES[m[1].toUpperCase()]) : undefined;
    const value = m ? Number(m[2]) : NaN;
    if (!key || !(value >= 0 && value <= STAT_MAX)) bad.push(t);
    else base[key] = value;
  }
  return { base, bad };
}

// Avatar stages by streak: a couch potato at 0, a legend at 100 days.
export type Stage = { at: number; key: string };
export const STAGES: Stage[] = [
  { at: 0, key: 'potato' },
  { at: 3, key: 'waking' },
  { at: 7, key: 'rookie' },
  { at: 14, key: 'fit' },
  { at: 30, key: 'warrior' },
  { at: 60, key: 'master' },
  { at: 100, key: 'legend' },
];

export function stageOf(streak: number): { index: number; stage: Stage; next: Stage | null } {
  let index = 0;
  for (let i = 0; i < STAGES.length; i++) if (streak >= STAGES[i].at) index = i;
  return { index, stage: STAGES[index], next: STAGES[index + 1] ?? null };
}

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export type HeroInput = {
  today: string;
  checkCounts: Record<string, number>; // program items ticked per day (kept for good)
  studyTicks: string[]; // lesson ids "<date>#<n>"
  plan: Plan | null;
  garden: string[]; // garden days: skipped, they neither break nor extend the streak
  base: Partial<Record<StatKey, number>>;
};

export type Hero = {
  xp: number;
  todayXp: number;
  level: number;
  into: number;
  need: number;
  streak: number;
  best: number;
  activeDays: number;
  stage: ReturnType<typeof stageOf>;
  stats: { key: StatKey; base: number; earned: number; value: number; progress: number; per: number }[];
};

export function hero(input: HeroInput): Hero {
  const xpByDay = new Map<string, number>();
  const add = (day: string, xp: number) => xpByDay.set(day, (xpByDay.get(day) ?? 0) + xp);
  for (const [day, n] of Object.entries(input.checkCounts)) if (n > 0) add(day, n * CHECK_XP);

  const lessons = new Map<string, { subject: string; minutes: number }>();
  for (const w of input.plan?.weeks ?? []) for (const d of w.days) for (const l of d.lessons) lessons.set(l.id, l);
  const lessonCount: Partial<Record<StatKey, number>> = {};
  for (const id of new Set(input.studyTicks)) {
    const l = lessons.get(id);
    if (!l) continue;
    add(id.split('#')[0], l.minutes);
    const k = statOf(l.subject);
    if (k) lessonCount[k] = (lessonCount[k] ?? 0) + 1;
  }

  const active = new Set([...xpByDay.keys()].filter((d) => d <= input.today));
  const garden = new Set(input.garden);
  const xp = [...xpByDay.values()].reduce((a, b) => a + b, 0);

  // Current streak: back from today; today counts once it has a tick but never breaks the run.
  let streak = 0;
  if (active.size) {
    const first = [...active].sort()[0];
    for (let d = input.today; d >= first; d = addDays(d, -1)) {
      if (active.has(d)) streak += 1;
      else if (d === input.today || garden.has(d)) continue;
      else break;
    }
  }
  // Best streak ever, with the same rules.
  let best = 0;
  let run = 0;
  const days = [...active].sort();
  if (days.length) {
    for (let d = days[0]; d <= input.today; d = addDays(d, 1)) {
      if (active.has(d)) best = Math.max(best, ++run);
      else if (!garden.has(d) && d !== input.today) run = 0;
    }
  }

  const stats = STATS.map((key) => {
    const per = STAT_SOURCES[key].per;
    const count = key === 'CON' ? active.size : (lessonCount[key] ?? 0);
    const base = Math.max(0, Math.min(STAT_MAX, input.base[key] ?? 0));
    const earned = Math.floor(count / per);
    return { key, base, earned, value: Math.min(STAT_MAX, base + earned), progress: (count % per) / per, per };
  });

  const lv = levelOf(xp);
  return {
    xp,
    todayXp: xpByDay.get(input.today) ?? 0,
    ...lv,
    streak,
    best: Math.max(best, streak),
    activeDays: active.size,
    stage: stageOf(streak),
    stats,
  };
}

// Level titles, every five levels.
export function titleIndex(level: number): number {
  return Math.min(7, Math.floor(level / 5));
}
