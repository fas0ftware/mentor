// What the phone keeps: the pairing (address + token), the last task list, which urgent tasks it
// already announced. All of it in the app's own private storage; uninstalling removes it.
import Storage from 'expo-sqlite/kv-store';
import type { Pairing } from './pairing';
import type { Status, Task } from './iris';
import type { Wake } from './wake';
import type { Work } from './work';
import { setLanguage, type Language } from './i18n';

const K = { pairing: 'pairing', tasks: 'tasks', seen: 'seen', synced: 'synced', status: 'status' };
// The program and preferences are not part of the pairing: unpairing keeps them.
const P = { schedule: 'schedule', prefs: 'prefs', checks: 'checks', pulled: 'pulled', study: 'study', studyTicks: 'studyTicks', studyPulled: 'studyPulled',
  checkCounts: 'checkCounts', garden: 'garden', heroBase: 'heroBase', heroBaseFromPlan: 'heroBaseFromPlan', heroSeen: 'heroSeen',
  health: 'health', slips: 'slips', cravings: 'cravings', dizzy: 'dizzy', weights: 'weights', fuel: 'fuel', wake: 'wake', wakeLog: 'wakeLog', work: 'work' };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = Storage.getItemSync(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  Storage.setItemSync(key, JSON.stringify(value));
}

export const getPairing = () => read<Pairing | null>(K.pairing, null);
export const setPairing = (p: Pairing) => write(K.pairing, p);
export function clearAll() {
  for (const key of Object.values(K)) Storage.removeItemSync(key);
}

export const getTasks = () => read<Task[]>(K.tasks, []);
export const setTasks = (t: Task[]) => write(K.tasks, t);
export const getSeen = () => read<Record<string, number>>(K.seen, {});
export const setSeen = (s: Record<string, number>) => write(K.seen, s);
export const getSynced = () => read<number>(K.synced, 0);
export const setSynced = (ms: number) => write(K.synced, ms);
export const getStatus = () => read<Status | null>(K.status, null);
export const setStatus = (s: Status) => write(K.status, s);

/** `clock`: the timed schedule is in use (its tab, its reminders, the 08:15 and 08:30 notes). Off by default since 0.11.2. */
export type Prefs = { hourly: boolean; lead: number; theme: 'system' | 'dark' | 'light'; scheduleOn: boolean; fromComputer: boolean; clock: boolean; lang: Language };
export const DEFAULT_PREFS: Prefs = { hourly: true, lead: 0, theme: 'system', scheduleOn: true, fromComputer: false, clock: false, lang: 'system' };

export const getScheduleText = () => read<string>(P.schedule, '');
export const setScheduleText = (t: string) => write(P.schedule, t);
export const getPrefs = (): Prefs => ({ ...DEFAULT_PREFS, ...read<Partial<Prefs>>(P.prefs, {}) });
export function setPrefs(p: Prefs) {
  write(P.prefs, p);
  setLanguage(p.lang);
}
/** The schedule as it counts now: with the timed part off, one without any clock time. */
export const getActiveSchedule = () => (getPrefs().clock ? getScheduleText() : '// off');
setLanguage(getPrefs().lang); // for the screens and for work done while the app is closed

// Ticks on today's program: { "2026-11-27": ["item id", ...] }, only the last 14 days are kept.
export function getChecks(day: string): string[] {
  return read<Record<string, string[]>>(P.checks, {})[day] ?? [];
}
export function toggleCheck(day: string, id: string): string[] {
  const all = read<Record<string, string[]>>(P.checks, {});
  const list = new Set(all[day] ?? []);
  if (list.has(id)) list.delete(id);
  else list.add(id);
  all[day] = [...list];
  // The character's XP needs every day, so the count per day is kept for good (the ids only 14 days).
  const counts = getCheckCounts();
  counts[day] = list.size;
  write(P.checkCounts, counts);
  const keep = Object.keys(all).sort().slice(-14);
  write(P.checks, Object.fromEntries(keep.map((k) => [k, all[k]])));
  return all[day];
}

// The computer's schedule file time last taken (seconds), so an unchanged file never overwrites edits.
export const getPulled = () => read<number>(P.pulled, 0);
export const setPulled = (t: number) => write(P.pulled, t);

// From a notification button: tick without ever unticking.
export function addCheck(day: string, id: string) {
  if (!getChecks(day).includes(id)) toggleCheck(day, id);
}
export const getAllChecks = () => read<Record<string, string[]>>(P.checks, {});

// The last waking, and the wakings of the last 60 days (date -> ms).
export const getWake = () => read<Wake | null>(P.wake, null);
export const getWakeLog = () => read<Record<string, number>>(P.wakeLog, {});
export function setWake(w: Wake) {
  write(P.wake, w);
  const log = { ...getWakeLog(), [w.day]: w.at };
  write(P.wakeLog, Object.fromEntries(Object.keys(log).sort().slice(-60).map((k) => [k, log[k]])));
}

// The work log (0.11): what was done and for how long. Kept for good: the character's XP needs it.
export const getWork = () => read<Work[]>(P.work, []);
export function addWork(w: Omit<Work, 'id'>) {
  // a day has one "kept to the diet" answer: a new one replaces it
  const rest = w.ok === undefined ? getWork() : getWork().filter((x) => x.day !== w.day || x.ok === undefined);
  write(P.work, [...rest, { ...w, id: `${Date.now().toString(36)}-${rest.length}` }].slice(-20000));
}
export const removeWork = (id: string) => write(P.work, getWork().filter((w) => w.id !== id));

// The study plan (Mentor 0.5): its text, the lessons ticked (ids "<date>#<n>", kept for the whole
// plan) and the computer's plan file time last taken.
export const getStudyText = () => read<string>(P.study, '');
export const setStudyText = (t: string) => write(P.study, t);
export const getStudyTicks = () => read<string[]>(P.studyTicks, []);
export const setStudyTicks = (t: string[]) => write(P.studyTicks, t.slice(-2000));
export const getStudyPulled = () => read<number>(P.studyPulled, 0);
export const setStudyPulled = (t: number) => write(P.studyPulled, t);

// The character (0.7). Ticks per day for good; days before 0.7 come from the 14 kept above.
export function getCheckCounts(): Record<string, number> {
  const counts = read<Record<string, number>>(P.checkCounts, {});
  for (const [day, ids] of Object.entries(getAllChecks())) if (!(day in counts)) counts[day] = ids.length;
  return counts;
}
// Garden days: no program, the streak skips them.
export const getGarden = () => read<string[]>(P.garden, []);
export function toggleGarden(day: string): string[] {
  const g = getGarden();
  const next = g.includes(day) ? g.filter((d) => d !== day) : [...g, day].sort().slice(-400);
  write(P.garden, next);
  return next;
}
// The level test's result ("STR 6, INT 3"): the stats' starting values. Empty = all 0.
export const getHeroBase = () => read<string>(P.heroBase, '');
export const setHeroBase = (t: string) => write(P.heroBase, t);
// The value a study plan's "@ Karakter:" line set last (so a hand-typed value is told apart).
export const getHeroBaseFromPlan = () => read<string>(P.heroBaseFromPlan, '');
export const setHeroBaseFromPlan = (t: string) => write(P.heroBaseFromPlan, t);
// The level and class ("INT/1") last shown, so a level up or a new class is announced once.
export const getHeroSeen = () => read<{ level: number; cls?: string }>(P.heroSeen, { level: 0, cls: 'potato/0' });
export const setHeroSeen = (v: { level: number; cls: string }) => write(P.heroSeen, v);

// ---- Health (0.9) ----
// Settings typed in the Health tab; the study plan's "@ Sağlık:" line fills what is not typed here.
export const getHealthText = () => read<string>(P.health, '');
export const setHealthText = (t: string) => write(P.health, t.slice(0, 400));
// Cigarettes smoked after the quit date (each one a time), cravings beaten, dizzy spells.
export const getSlips = () => read<number[]>(P.slips, []);
export const addSlip = (t: number) => write(P.slips, [...getSlips(), t].slice(-2000));
export const getCravings = () => read<number[]>(P.cravings, []);
export const addCraving = (t: number) => write(P.cravings, [...getCravings(), t].slice(-5000));
export const getDizzy = () => read<number[]>(P.dizzy, []);
export const addDizzy = (t: number) => write(P.dizzy, [...getDizzy(), t].slice(-500));
export type WeightEntry = { day: string; kg: number; waist?: number };
export const getWeights = () => read<WeightEntry[]>(P.weights, []);
export function addWeight(w: WeightEntry) {
  write(P.weights, [...getWeights().filter((x) => x.day !== w.day), w].slice(-1000));
}
// Water glasses, mineral water and salt per day: { "2026-12-20": { water: 6, mineral: 1, salt: 1 } }
export type Fuel = { water: number; mineral: number; salt: number };
export const getFuel = () => read<Record<string, Fuel>>(P.fuel, {});
export function setFuel(day: string, f: Fuel) {
  const all = getFuel();
  all[day] = f;
  const keep = Object.keys(all).sort().slice(-120);
  write(P.fuel, Object.fromEntries(keep.map((k) => [k, all[k]])));
}
