// Background work, defined before the app starts (imported first from index.ts):
// - a periodic sync (Android runs it about every 15 minutes or later, when it sees fit);
// - the Done / Snooze buttons of a task notification, which work with the app closed.
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { ACTION_DONE, ACTION_SNOOZE, ACTION_TICK, ACTION_WAKE, TASK_PREFIX } from './notifications';
import { activeDay, startDay } from './day';
import { itemFromNotification } from './lib/schedule';
import * as store from './lib/store';
import { act, syncNow } from './sync';

const SYNC_TASK = 'mentor-sync';
const ACTION_TASK = 'mentor-notification-action';

TaskManager.defineTask(SYNC_TASK, async () => {
  try {
    const r = await syncNow();
    return r.ok ? BackgroundTask.BackgroundTaskResult.Success : BackgroundTask.BackgroundTaskResult.Failed;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function handleAction(response: { actionIdentifier: string; notification: { request: { identifier: string } } }) {
  const id = response.notification.request.identifier;
  if (response.actionIdentifier === ACTION_WAKE) {
    await startDay();
    return true;
  }
  if (response.actionIdentifier === ACTION_TICK) {
    // A schedule reminder: tick that part of today (the reminder fires on its own day; past midnight it may still be yesterday's).
    const item = itemFromNotification(id);
    if (!item) return false;
    store.addCheck(activeDay(), item);
    await Notifications.dismissNotificationAsync(id).catch(() => {});
    return true;
  }
  if (!id.startsWith(TASK_PREFIX)) return false;
  const key = id.slice(TASK_PREFIX.length);
  if (response.actionIdentifier === ACTION_DONE) await act(key, 'done');
  else if (response.actionIdentifier === ACTION_SNOOZE) await act(key, 'snooze', 24);
  else return false;
  return true;
}

TaskManager.defineTask<Notifications.NotificationTaskPayload>(ACTION_TASK, async ({ data, error }) => {
  if (error || !data || !('actionIdentifier' in data)) return;
  try {
    await handleAction(data);
  } catch (e) {
    console.warn('Notification action failed', e);
  }
});

export async function registerBackground() {
  await Notifications.registerTaskAsync(ACTION_TASK).catch((e) => console.warn('action task', e));
  if (!(await TaskManager.isTaskRegisteredAsync(SYNC_TASK))) {
    await BackgroundTask.registerTaskAsync(SYNC_TASK, { minimumInterval: 15 }).catch((e) => console.warn('sync task', e));
  }
}
