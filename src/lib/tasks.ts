// Pure task logic: order, what is new and urgent, the morning plan text and time.
import type { Priority, Task } from './iris';
import type { Strings } from './i18n';

const RANK: Record<Priority, number> = { min: 0, low: 1, default: 2, high: 3, urgent: 4 };

export const isUrgent = (t: Task) => RANK[t.priority] >= RANK.high;

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => RANK[b.priority] - RANK[a.priority] || a.first_seen - b.first_seen);
}

export const openTasks = (tasks: Task[]) => sortTasks(tasks.filter((t) => t.state === 'open'));

// Urgent open tasks the phone has not told you about yet. `seen` holds keys already announced
// (with the number of times they were reopened, so a task that came back is announced again).
export function newUrgent(tasks: Task[], seen: Record<string, number>): Task[] {
  return openTasks(tasks).filter((t) => isUrgent(t) && (seen[t.key] === undefined || seen[t.key] < t.reopened));
}

export function markSeen(seen: Record<string, number>, tasks: Task[], current: Task[]): Record<string, number> {
  const out: Record<string, number> = {};
  const alive = new Set(current.filter((t) => t.state === 'open' || t.state === 'snoozed').map((t) => t.key));
  for (const [k, v] of Object.entries(seen)) if (alive.has(k)) out[k] = v; // forget closed ones
  for (const t of tasks) out[t.key] = t.reopened;
  return out;
}

export function planText(tasks: Task[], s: Strings): { title: string; body: string } | null {
  const open = openTasks(tasks);
  if (!open.length) return null;
  const lines = open.slice(0, 6).map((t, i) => `${i + 1}. ${isUrgent(t) ? '! ' : ''}${t.title}`);
  if (open.length > 6) lines.push(s.andMore(open.length - 6));
  return { title: s.planTitle(open.length), body: lines.join('\n') };
}

// "08:30" -> { hour: 8, minute: 30 }, or null when off/invalid.
export function parseClock(at: string | undefined): { hour: number; minute: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec((at || '').trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  return hour <= 23 && minute <= 59 ? { hour, minute } : null;
}
