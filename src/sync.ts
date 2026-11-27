// One sync: ask Iris for the list, keep it, announce new urgent tasks, refresh the morning plan.
// Used by the screen (pull to refresh) and by the background task.
import { IrisClient, IrisError, type Task } from './lib/iris';
import { deviceStrings } from './lib/i18n';
import * as store from './lib/store';
import { markSeen, newUrgent, planText } from './lib/tasks';
import { dismissTask, hasPermission, notifyTask, schedulePlan } from './notifications';

export type SyncResult = { ok: true; tasks: Task[] } | { ok: false; error: string; tasks: Task[] };

export async function syncNow(): Promise<SyncResult> {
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
    const allowed = await hasPermission();
    if (allowed) {
      for (const t of fresh) await notifyTask(t);
      // A task that closed (or was ticked elsewhere) should not stay in the notification shade.
      for (const t of tasks) if (t.state !== 'open') await dismissTask(t.key);
      await schedulePlan(planText(tasks, deviceStrings()), status.plan_at);
    }
    store.setSeen(markSeen(seen, allowed ? fresh : [], tasks));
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
