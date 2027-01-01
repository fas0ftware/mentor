// The character (Mentor 0.7): XP and levels from what you tick, six D&D-style stats that grow with
// the subjects you study, and a class that follows the stats: your strongest one or two decide what
// you become (a Codemancer, an Iron Monk, a Tech Baron …), your level how far along that path you are.
// Pure functions only: the screens pass in what the store keeps.
//
// XP: the minutes you log (90 min of software = 90 XP), a ticked program item or a kept diet 10 XP. A
// lesson ticked without a log entry gives its planned minutes.
// Streak: days in a row with at least one tick. Garden days (and today, until it is over) neither
// break nor extend it. A running streak adds 5% XP per day in a row (up to +50%); a missed day costs
// MISS_XP and two days of discipline (CON). Stats: a base from the level test (0 until then) plus
// one point for every few lessons of the subject behind that stat.
import type { Plan } from './study';
import type { Area, Work } from './work';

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

export const MISS_XP = 40; // XP lost for each missed day (not a garden day)
export const BONUS_STEP = 0.05; // +5% XP per day already in the streak
export const BONUS_MAX = 10; // … up to +50%

// ---- classes ----------------------------------------------------------------------------------
// Below CLASS_MIN in every stat you are a couch potato. Otherwise the strongest stat decides; when
// the second one is close (at least 75% of the first) the class is a hybrid of the two; when the top
// three are within one point (and at least 6) you are a polymath. Tier by level: 0–9, 10–24, 25+.
export const CLASS_MIN = 3;
export const TIER_AT = [0, 10, 25];

export type ClassInfo = { key: string; main: StatKey | null; second: StatKey | null; tier: number };

export function classOf(values: Record<StatKey, number>, level: number): ClassInfo {
  const tier = TIER_AT.filter((at) => level >= at).length - 1;
  const order = [...STATS].sort((a, b) => values[b] - values[a] || STATS.indexOf(a) - STATS.indexOf(b));
  const [a, b, c] = order;
  if (values[a] < CLASS_MIN) return { key: 'potato', main: null, second: null, tier: 0 };
  if (values[c] >= 6 && values[a] - values[c] <= 1) return { key: 'polymath', main: a, second: b, tier };
  if (values[b] >= CLASS_MIN && values[b] >= 0.75 * values[a]) {
    const [x, y] = [a, b].sort((p, q) => STATS.indexOf(p) - STATS.indexOf(q));
    return { key: `${x}+${y}`, main: a, second: b, tier };
  }
  return { key: a, main: a, second: null, tier };
}

// Every class key the game knows: potato, polymath, six pure ones and the fifteen pairs.
export const CLASS_KEYS: string[] = [
  'potato',
  ...STATS,
  ...STATS.flatMap((x, i) => STATS.slice(i + 1).map((y) => `${x}+${y}`)),
  'polymath',
];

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
  work?: Work[]; // the work log (0.11)
  garden: string[]; // garden days: skipped, they neither break nor extend the streak
  base: Partial<Record<StatKey, number>>;
  health?: { xp: number; conDays: number }; // smoke-free days and beaten cravings (0.9)
};

export type Stat = { key: StatKey; base: number; earned: number; value: number; progress: number; per: number };

export type Hero = {
  xp: number;
  todayXp: number;
  bonusXp: number; // all the streak bonus so far
  lostXp: number; // all the XP lost to missed days
  bonus: number; // today's streak bonus, 0–0.5
  missed: number; // missed days so far
  tired: boolean; // a day was missed in the last three days: the "tired" look
  level: number;
  into: number;
  need: number;
  streak: number;
  best: number;
  activeDays: number;
  fitness: number; // 0 (round) … 1 (lean), from STR and CON
  cls: ClassInfo;
  stats: Stat[];
};

// The stat an area of the work log feeds; this many logged minutes count as one lesson.
const AREA_STAT: Partial<Record<Area, StatKey>> = { software: 'INT', cyber: 'INT', math: 'WIS', turkish: 'DEX', sport: 'STR', job: 'CHA' };
export const LESSON_MINUTES = 45;

export function hero(input: HeroInput): Hero {
  const xpByDay = new Map<string, number>();
  const add = (day: string, xp: number) => xpByDay.set(day, (xpByDay.get(day) ?? 0) + xp);
  for (const [day, n] of Object.entries(input.checkCounts)) if (n > 0) add(day, n * CHECK_XP);

  const lessons = new Map<string, { subject: string; minutes: number }>();
  for (const w of input.plan?.weeks ?? []) for (const d of w.days) for (const l of d.lessons) lessons.set(l.id, l);
  const lessonCount: Partial<Record<StatKey, number>> = {};
  const logged = new Set<string>();
  const minutes: Partial<Record<StatKey, number>> = {};
  for (const w of input.work ?? []) {
    if (w.lesson) logged.add(w.lesson);
    const xp = w.area === 'diet' ? (w.ok ? CHECK_XP : 0) : w.minutes;
    if (xp > 0) add(w.day, xp);
    const k = AREA_STAT[w.area];
    if (k) minutes[k] = (minutes[k] ?? 0) + w.minutes;
  }
  for (const id of new Set(input.studyTicks)) {
    const l = lessons.get(id);
    if (!l || logged.has(id)) continue; // its logged minutes count instead
    add(id.split('#')[0], l.minutes);
    const k = statOf(l.subject);
    if (k) lessonCount[k] = (lessonCount[k] ?? 0) + 1;
  }

  for (const k of STATS) if (minutes[k]) lessonCount[k] = (lessonCount[k] ?? 0) + Math.floor((minutes[k] ?? 0) / LESSON_MINUTES);

  const garden = new Set(input.garden);
  const days = [...xpByDay.keys()].filter((d) => d <= input.today).sort();
  const active = new Set(days);

  // Walk every day from the first active one: the streak, its bonus, missed days and their cost.
  let run = 0;
  let best = 0;
  let bonusXp = 0;
  let missed = 0;
  let lastMiss = '';
  let todayBonus = 0;
  if (days.length) {
    for (let d = days[0]; d <= input.today; d = addDays(d, 1)) {
      if (active.has(d)) {
        const rate = BONUS_STEP * Math.min(run, BONUS_MAX);
        bonusXp += Math.round((xpByDay.get(d) ?? 0) * rate);
        run += 1;
        best = Math.max(best, run);
        if (d === input.today) todayBonus = rate;
      } else if (d === input.today) {
        todayBonus = BONUS_STEP * Math.min(run, BONUS_MAX);
      } else if (!garden.has(d)) {
        run = 0;
        missed += 1;
        lastMiss = d;
      }
    }
  }
  const earnedXp = [...xpByDay.entries()].filter(([d]) => d <= input.today).reduce((t, [, x]) => t + x, 0);
  const lostXp = missed * MISS_XP;
  const xp = Math.max(0, earnedXp + bonusXp - lostXp + (input.health?.xp ?? 0));

  const stats: Stat[] = STATS.map((key) => {
    const per = STAT_SOURCES[key].per;
    // Discipline: active days and smoke-free days, minus two for every missed day.
    const count = key === 'CON' ? Math.max(0, active.size + (input.health?.conDays ?? 0) - 2 * missed) : (lessonCount[key] ?? 0);
    const base = Math.max(0, Math.min(STAT_MAX, input.base[key] ?? 0));
    const earned = Math.floor(count / per);
    return { key, base, earned, value: Math.min(STAT_MAX, base + earned), progress: (count % per) / per, per };
  });
  const values = Object.fromEntries(stats.map((st) => [st.key, st.value])) as Record<StatKey, number>;

  const lv = levelOf(xp);
  const todayXp = xpByDay.get(input.today) ?? 0;
  return {
    xp,
    todayXp: todayXp + Math.round(todayXp * todayBonus),
    bonusXp,
    lostXp,
    bonus: todayBonus,
    missed,
    tired: !!lastMiss && lastMiss >= addDays(input.today, -3),
    ...lv,
    streak: run,
    best,
    activeDays: active.size,
    fitness: Math.max(0, Math.min(1, (values.STR + values.CON) / 24)),
    cls: classOf(values, lv.level),
    stats,
  };
}

// Level titles, every five levels.
export function titleIndex(level: number): number {
  return Math.min(7, Math.floor(level / 5));
}
