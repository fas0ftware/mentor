// Phone notifications: an urgent task at once (with Done / Snooze buttons), and the morning plan
// as a daily notification whose text is refreshed after every sync.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, SchedulableTriggerInputTypes } from 'expo-notifications';
import type { Task } from './lib/iris';
import { deviceStrings } from './lib/i18n';
import { parseClock } from './lib/tasks';

const CH_TASKS = 'tasks';
const CH_PLAN = 'plan';
export const CATEGORY = 'mentortask'; // letters only: Android category ids
export const ACTION_DONE = 'done';
export const ACTION_SNOOZE = 'snooze';
const PLAN_ID = 'plan';
export const TASK_PREFIX = 'task|'; // notification id = "task|<iris key>"

export async function configureNotifications() {
  const s = deviceStrings();
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CH_TASKS, { name: s.channelTasks, importance: AndroidImportance.HIGH });
    await Notifications.setNotificationChannelAsync(CH_PLAN, { name: s.channelPlan, importance: AndroidImportance.DEFAULT });
  }
  await Notifications.setNotificationCategoryAsync(CATEGORY, [
    { identifier: ACTION_DONE, buttonTitle: s.done, options: { opensAppToForeground: false } },
    { identifier: ACTION_SNOOZE, buttonTitle: s.snoozeDay, options: { opensAppToForeground: false } },
  ]);
}

export async function hasPermission() {
  return (await Notifications.getPermissionsAsync()).status === 'granted';
}

export async function askPermission() {
  return (await Notifications.requestPermissionsAsync()).status === 'granted';
}

export async function notifyTask(t: Task) {
  const s = deviceStrings();
  const body = [t.action, t.command ? `$ ${t.command}` : ''].filter(Boolean).join('\n');
  await Notifications.scheduleNotificationAsync({
    identifier: TASK_PREFIX + t.key,
    content: {
      title: `${s.todo}: ${t.title}${t.reopened ? ` (${s.stillThere})` : ''}`,
      body,
      categoryIdentifier: CATEGORY,
      data: { key: t.key },
    },
    trigger: Platform.OS === 'android' ? { channelId: CH_TASKS } : null,
  });
}

// One daily notification at `planAt` with the current list; cancelled when nothing is open.
export async function schedulePlan(plan: { title: string; body: string } | null, planAt: string | undefined) {
  await Notifications.cancelScheduledNotificationAsync(PLAN_ID).catch(() => {});
  const clock = parseClock(planAt);
  if (!plan || !clock) return;
  await Notifications.scheduleNotificationAsync({
    identifier: PLAN_ID,
    content: { title: plan.title, body: plan.body },
    trigger: {
      type: SchedulableTriggerInputTypes.DAILY,
      hour: clock.hour,
      minute: clock.minute,
      ...(Platform.OS === 'android' ? { channelId: CH_PLAN } : {}),
    },
  });
}

export async function dismissTask(key: string) {
  await Notifications.dismissNotificationAsync(TASK_PREFIX + key).catch(() => {});
}
