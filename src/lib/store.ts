// What the phone keeps: the pairing (address + token), the last task list, which urgent tasks it
// already announced. All of it in the app's own private storage; uninstalling removes it.
import Storage from 'expo-sqlite/kv-store';
import type { Pairing } from './pairing';
import type { Status, Task } from './iris';

const K = { pairing: 'pairing', tasks: 'tasks', seen: 'seen', synced: 'synced', status: 'status' };
// The program and preferences are not part of the pairing: unpairing keeps them.
const P = { schedule: 'schedule', prefs: 'prefs', checks: 'checks', pulled: 'pulled', study: 'study', studyTicks: 'studyTicks', studyPulled: 'studyPulled' };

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

export type Prefs = { hourly: boolean; lead: number; theme: 'system' | 'dark' | 'light'; scheduleOn: boolean; fromComputer: boolean };
export const DEFAULT_PREFS: Prefs = { hourly: true, lead: 0, theme: 'system', scheduleOn: true, fromComputer: false };

export const getScheduleText = () => read<string>(P.schedule, '');
export const setScheduleText = (t: string) => write(P.schedule, t);
export const getPrefs = (): Prefs => ({ ...DEFAULT_PREFS, ...read<Partial<Prefs>>(P.prefs, {}) });
export const setPrefs = (p: Prefs) => write(P.prefs, p);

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

// The study plan (Mentor 0.5): its text, the lessons ticked (ids "<date>#<n>", kept for the whole
// plan) and the computer's plan file time last taken.
export const getStudyText = () => read<string>(P.study, '');
export const setStudyText = (t: string) => write(P.study, t);
export const getStudyTicks = () => read<string[]>(P.studyTicks, []);
export const setStudyTicks = (t: string[]) => write(P.studyTicks, t.slice(-2000));
export const getStudyPulled = () => read<number>(P.studyPulled, 0);
export const setStudyPulled = (t: number) => write(P.studyPulled, t);
