// Health (Mentor 0.9): quitting smoking, the eating window and long fasts, and weight. Pure
// functions (tested); the store keeps the logs, the Health tab shows them.
//
// The settings come from the study plan's "@ Sağlık:" line (written on the computer, so nothing
// personal lives in this repository) or are typed in the Health tab:
//
//   @ Sağlık: bırakma 2030-01-01; sigara 20; paket 100; omad 17:00-18:00; 36s 2030-01-06..2030-03-03 08:30; boy 180; hedef 80
//
// Fasting is planned around one eating window a day. With "36s" every Sunday in the range has no
// window (Saturday's meal to Monday's break time) unless Saturday or Sunday is a garden day or the
// Sunday falls in the first week after the quit date: two hard things never share a weekend.

export type HealthSettings = {
  quit: string;            // YYYY-MM-DD, '' = not set
  perDay: number;          // cigarettes a day before quitting, 0 = not set
  packPrice: number;       // price of a pack of 20, 0 = not set
  eatStart: string;        // HH:MM, or +H:MM after waking (lib/wake.ts)
  eatEnd: string;          // HH:MM
  longFrom: string;        // YYYY-MM-DD, '' = no long fasts
  longTo: string;
  longBreak: string;       // HH:MM on Monday
  height: number;          // cm, 0 = not set
  target: number;          // kg, 0 = not set
};

export const DEFAULT_HEALTH: HealthSettings = {
  quit: '', perDay: 0, packPrice: 0, eatStart: '17:00', eatEnd: '18:00', longFrom: '', longTo: '', longBreak: '08:30', height: 0, target: 0,
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]?\d|2[0-3]):([0-5]\d)$/;
const AFTER = /^\+(\d{1,2}):([0-5]\d)$/;
const norm = (t: string) => {
  const a = AFTER.exec(t);
  if (a) return Number(a[1]) < 24 ? `+${a[1].padStart(2, '0')}:${a[2]}` : null;
  const m = TIME.exec(t);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : null;
};

/** "bırakma 2030-01-01; sigara 20; …" → settings (unknown parts are listed in `bad`). */
export function parseHealth(text: string, base: HealthSettings = DEFAULT_HEALTH): { settings: HealthSettings; bad: string[] } {
  const s = { ...base };
  const bad: string[] = [];
  for (const part of text.split(/[;\n]+/)) {
    const t = part.trim();
    if (!t) continue;
    const [rawKey, ...rest] = t.split(/\s+/);
    const key = rawKey.toLocaleLowerCase('tr').replace(/:$/, '');
    const value = rest.join(' ').trim();
    const num = Number(value.replace(',', '.'));
    let ok = true;
    if (['bırakma', 'birakma', 'quit'].includes(key)) {
      ok = DATE.test(value);
      if (ok) s.quit = value;
    } else if (['sigara', 'cigarettes'].includes(key)) {
      ok = num > 0 && num <= 100;
      if (ok) s.perDay = num;
    } else if (['paket', 'pack'].includes(key)) {
      ok = num > 0 && num < 100000;
      if (ok) s.packPrice = num;
    } else if (['omad', 'öğün', 'ogun', 'meal'].includes(key)) {
      const m = /^(\S+)\s*-\s*(\S+)$/.exec(value);
      const a = m && norm(m[1]);
      const b = m && norm(a?.startsWith('+') && !m[2].startsWith('+') ? `+${m[2]}` : m[2]);
      ok = Boolean(a && b && a[0] === '+' === (b[0] === '+') && a < b);
      if (ok) {
        s.eatStart = a as string;
        s.eatEnd = b as string;
      }
    } else if (['36s', '36h', 'uzun', 'long'].includes(key)) {
      const m = /^(\d{4}-\d{2}-\d{2})\s*\.\.\s*(\d{4}-\d{2}-\d{2})(?:\s+(\S+))?$/.exec(value);
      ok = Boolean(m && m[1] <= m[2] && (!m[3] || norm(m[3])));
      if (ok && m) {
        s.longFrom = m[1];
        s.longTo = m[2];
        if (m[3]) s.longBreak = norm(m[3]) as string;
      }
    } else if (['boy', 'height'].includes(key)) {
      ok = num >= 100 && num <= 250;
      if (ok) s.height = num;
    } else if (['hedef', 'target'].includes(key)) {
      ok = num >= 30 && num <= 300;
      if (ok) s.target = num;
    } else {
      ok = false;
    }
    if (!ok) bad.push(t);
  }
  return { settings: s, bad };
}

// ---- dates ------------------------------------------------------------------------------------
const pad = (n: number) => String(n).padStart(2, '0');
export const dayOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** When that day's waking was; without it 08:00 stands in. */
export type WakeOn = (day: string) => number | undefined;
function at(day: string, hhmm: string, wake?: WakeOn): number {
  const a = AFTER.exec(hhmm);
  if (a) return (wake?.(day) ?? at(day, '08:00')) + (Number(a[1]) * 60 + Number(a[2])) * 60000;
  const [y, m, d] = day.split('-').map(Number);
  const [h, mi] = hhmm.split(':').map(Number);
  return new Date(y, m - 1, d, h, mi, 0, 0).getTime();
}
function shift(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return dayOf(new Date(y, m - 1, d + n, 12));
}
const weekday = (day: string) => new Date(`${day}T12:00:00`).getDay();   // 0 = Sunday
const daysBetween = (a: string, b: string) => Math.round((at(b, '12:00') - at(a, '12:00')) / 86400000);

// ---- smoking ----------------------------------------------------------------------------------
export type Milestone = { after: number; key: string };
const MIN = 60000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
// What the body does after the last cigarette (the usual public-health timeline; rough, not a promise).
export const MILESTONES: Milestone[] = [
  { after: 20 * MIN, key: 'pulse' },
  { after: 12 * HOUR, key: 'co' },
  { after: 2 * DAY, key: 'taste' },
  { after: 3 * DAY, key: 'breath' },
  { after: 14 * DAY, key: 'circulation' },
  { after: 30 * DAY, key: 'cough' },
  { after: 90 * DAY, key: 'lungs' },
  { after: 365 * DAY, key: 'heart' },
  { after: 5 * 365 * DAY, key: 'stroke' },
  { after: 10 * 365 * DAY, key: 'cancer' },
];

export type Smoking =
  | { state: 'unset' }
  | { state: 'before'; days: number; quitAt: number }
  | { state: 'free'; since: number; freeMs: number; totalMs: number; notSmoked: number; saved: number; slips: number;
      reached: Milestone[]; next: Milestone | null; cleanDays: number };

export function smoking(s: HealthSettings, slips: number[], now: number): Smoking {
  if (!s.quit) return { state: 'unset' };
  const quitAt = at(s.quit, '00:00');
  if (now < quitAt) return { state: 'before', days: Math.ceil((quitAt - now) / DAY), quitAt };
  const after = slips.filter((t) => t >= quitAt && t <= now).sort((a, b) => a - b);
  const since = after.length ? after[after.length - 1] : quitAt;
  const freeMs = now - since;
  const totalMs = now - quitAt;
  const notSmoked = Math.max(0, Math.floor((totalMs / DAY) * s.perDay) - after.length);
  const slipDays = new Set(after.map((t) => dayOf(new Date(t))));
  let cleanDays = 0;
  for (let d = s.quit; at(d, '00:00') + DAY <= now; d = shift(d, 1)) if (!slipDays.has(d)) cleanDays += 1;
  return {
    state: 'free', since, freeMs, totalMs, notSmoked, saved: s.packPrice ? (notSmoked * s.packPrice) / 20 : 0, slips: after.length,
    reached: MILESTONES.filter((m) => freeMs >= m.after), next: MILESTONES.find((m) => freeMs < m.after) ?? null, cleanDays,
  };
}

// ---- fasting ----------------------------------------------------------------------------------
export type Window = { start: number; end: number; kind: 'meal' | 'break' };

/** Whether the Sunday `sunday` is a 36-hour fast, and if not, why not. */
export function longFast(s: HealthSettings, sunday: string, garden: string[]): 'yes' | 'no' | 'garden' | 'quit-week' {
  if (!s.longFrom || weekday(sunday) !== 0 || sunday < s.longFrom || sunday > s.longTo) return 'no';
  if (garden.includes(sunday) || garden.includes(shift(sunday, -1))) return 'garden';
  if (s.quit) {
    const d = daysBetween(s.quit, sunday);
    if (d >= 0 && d <= 6) return 'quit-week';
  }
  return 'yes';
}

/** The eating windows of one day. */
export function windows(s: HealthSettings, day: string, garden: string[], wake?: WakeOn): Window[] {
  const out: Window[] = [];
  if (weekday(day) === 1 && longFast(s, shift(day, -1), garden) === 'yes') {
    out.push({ start: at(day, s.longBreak, wake), end: at(day, s.longBreak, wake) + HOUR, kind: 'break' });
  }
  if (longFast(s, day, garden) !== 'yes') out.push({ start: at(day, s.eatStart, wake), end: at(day, s.eatEnd, wake), kind: 'meal' });
  return out;
}

export type Fasting = {
  state: 'eating' | 'fasting';
  since: number;          // end of the last window (fasting) or start of this one (eating)
  until: number;          // next window's start (fasting) or this window's end (eating)
  next: Window | null;
  long: boolean;          // this fast is a 36-hour one
  hours: number;          // hours fasted so far
  planned: number;        // hours this fast is planned to last
};

export function fasting(s: HealthSettings, now: number, garden: string[], wake?: WakeOn): Fasting {
  const today = dayOf(new Date(now));
  const all: Window[] = [];
  for (let i = -3; i <= 3; i++) all.push(...windows(s, shift(today, i), garden, wake));
  all.sort((a, b) => a.start - b.start);
  const current = all.find((w) => w.start <= now && now < w.end);
  const next = all.find((w) => w.start > now) ?? null;
  if (current) {
    return { state: 'eating', since: current.start, until: current.end, next, long: false, hours: 0, planned: 0 };
  }
  const last = [...all].reverse().find((w) => w.end <= now);
  const since = last ? last.end : now;
  const until = next ? next.start : now;
  const planned = (until - since) / HOUR;
  return { state: 'fasting', since, until, next, long: planned > 30, hours: (now - since) / HOUR, planned };
}

// ---- weight -----------------------------------------------------------------------------------
export type Weight = { day: string; kg: number; waist?: number };

export function weightSummary(entries: Weight[], s: HealthSettings) {
  const sorted = [...entries].sort((a, b) => a.day.localeCompare(b.day));
  if (!sorted.length) return null;
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const bmi = s.height ? last.kg / (s.height / 100) ** 2 : 0;
  const lost = first.kg - last.kg;
  const toGo = s.target ? last.kg - s.target : 0;
  const progress = s.target && first.kg > s.target ? Math.max(0, Math.min(1, lost / (first.kg - s.target))) : 0;
  return { first, last, lost, toGo, progress, bmi: Math.round(bmi * 10) / 10, entries: sorted };
}

// ---- the character --------------------------------------------------------------------------
export const CLEAN_DAY_XP = 15;
export const CRAVING_XP = 5;
export const CRAVINGS_A_DAY = 5;

/** XP for smoke-free days and beaten cravings (at most five a day), and discipline days for CON. */
export function healthXp(smokingState: Smoking, cravings: number[]): { xp: number; conDays: number } {
  const byDay = new Map<string, number>();
  for (const t of cravings) {
    const d = dayOf(new Date(t));
    byDay.set(d, Math.min(CRAVINGS_A_DAY, (byDay.get(d) ?? 0) + 1));
  }
  const craved = [...byDay.values()].reduce((a, n) => a + n, 0);
  const clean = smokingState.state === 'free' ? smokingState.cleanDays : 0;
  return { xp: clean * CLEAN_DAY_XP + craved * CRAVING_XP, conDays: clean };
}

/** "3 g 4 sa", "5 sa 12 dk", "7 dk" */
export function span(ms: number, u: { d: string; h: string; m: string }): string {
  const t = Math.max(0, ms);
  const d = Math.floor(t / DAY);
  const h = Math.floor((t % DAY) / HOUR);
  const m = Math.floor((t % HOUR) / MIN);
  if (d) return `${d} ${u.d} ${h} ${u.h}`;
  if (h) return `${h} ${u.h} ${m} ${u.m}`;
  return `${m} ${u.m}`;
}
