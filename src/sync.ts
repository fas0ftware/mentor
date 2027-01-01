// One sync: ask Iris for the list, keep it, announce new urgent tasks, refresh the morning plan.
// Used by the screen (pull to refresh) and by the background task.
import { IrisClient, IrisError, type Task } from './lib/iris';
import { deviceStrings } from './lib/i18n';
import * as store from './lib/store';
import { markSeen, newUrgent, planText } from './lib/tasks';
import { applySchedule, applyStudy, dismissTask, hasPermission, notifyTask, schedulePlan } from './notifications';
import { parseSchedule } from './lib/schedule';
import { parseStudy } from './lib/study';
import { isQuiet, withoutClock } from './lib/wake';
import { takePlanBase } from './heroState';

export type SyncResult = { ok: true; tasks: Task[] } | { ok: false; error: string; tasks: Task[] };

// Opening the app, the Tasks tab and the background may ask at the same moment: one sync serves all.
let running: Promise<SyncResult> | null = null;
export function syncNow(): Promise<SyncResult> {
  running ??= sync().finally(() => {
    running = null;
  });
  return running;
}

async function sync(): Promise<SyncResult> {
  const pairing = store.getPairing();
  if (!pairing) return { ok: false, error: 'not-paired', tasks: [] };
  const client = new IrisClient(pairing);
  try {
    const [status, tasks] = await Promise.all([client.status(), client.tasks('all')]);
    store.setStatus(status);
    store.setTasks(tasks);
    store.setSynced(Date.now());
    const seen = store.getSeen();
    const fresh = newUrgent(tasks, seen);
    // While you sleep nothing is announced; what is new then is told at the next sync after waking.
    const schedule = store.getActiveSchedule();
    const items = parseSchedule(schedule).items;
    const noClock = withoutClock(schedule, items);
    const allowed = (await hasPermission()) && !isQuiet(items, store.getWake(), Date.now());
    if (allowed) {
      for (const t of fresh) await notifyTask(t);
      // A task that closed (or was ticked elsewhere) should not stay in the notification shade.
      for (const t of tasks) if (t.state !== 'open') await dismissTask(t.key);
      await schedulePlan(noClock ? null : planText(tasks, deviceStrings()), status.plan_at);
    }
    store.setSeen(markSeen(seen, allowed ? fresh : [], tasks));
    await pullSchedule(client);
    await pullStudy(client);
    // A schedule that no longer goes by the clock: the 08:15 and 08:30 notes of the old one must not ring.
    const latest = store.getActiveSchedule();
    if (!noClock && withoutClock(latest, parseSchedule(latest).items)) {
      await schedulePlan(null, undefined);
      await applyStudy(parseStudy(store.getStudyText()));
    }
    return { ok: true, tasks };
  } catch (e) {
    const error = e instanceof IrisError ? e.message : 'unreachable';
    return { ok: false, error, tasks: store.getTasks() };
  }
}

// From the screen or a notification button.
export async function act(key: string, what: 'done' | 'snooze' | 'reopen', hours?: number) {
  const pairing = store.getPairing();
  if (!pairing) throw new IrisError('not-paired');
  await new IrisClient(pairing).act(key, what, hours);
  await dismissTask(key);
  return syncNow();
}

// With "take the schedule from the computer" on: a newer schedule file replaces the one here.
async function pullSchedule(client: IrisClient) {
  const prefs = store.getPrefs();
  if (!prefs.fromComputer) return;
  try {
    const { text, updated } = await client.schedule();
    if (!text.trim() || updated <= store.getPulled()) return;
    store.setScheduleText(text);
    store.setPulled(updated);
    await applySchedule(parseSchedule(store.getActiveSchedule()).items, { on: prefs.scheduleOn, hourly: prefs.hourly, lead: prefs.lead });
  } catch {
    /* an older Iris without /api/schedule, or offline: keep the schedule we have */
  }
}

// The study plan always comes from the computer when one is set there (iris study FILE); a newer
// file replaces the one here. Ticks are kept: they are by date and position.
async function pullStudy(client: IrisClient) {
  try {
    const { text, updated } = await client.study();
    if (!text.trim() || updated <= store.getStudyPulled()) return;
    if (!parseStudy(text).weeks.length) return;
    store.setStudyText(text);
    store.setStudyPulled(updated);
    takePlanBase(text);
  } catch {
    /* an older Iris without /api/study, or offline */
  }
  await applyStudy(parseStudy(store.getStudyText()));
}
