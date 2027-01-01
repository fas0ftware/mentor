// Phone notifications: an urgent task at once (with Done / Snooze buttons), and the morning plan
// as a daily notification whose text is refreshed after every sync.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, SchedulableTriggerInputTypes } from 'expo-notifications';
import type { Task } from './lib/iris';
import { deviceStrings } from './lib/i18n';
import { parseClock } from './lib/tasks';
import { dayReminders, parseSchedule, reminders, weekday, type Item, type Reminder } from './lib/schedule';
import * as store from './lib/store';
import { bedtime, isAwake, resolve, timeOf, usesWake, withoutClock } from './lib/wake';
import { addDays, dateKey, dayText, findDay, type Plan, type StudyDay } from './lib/study';

const CH_TASKS = 'tasks';
const CH_PLAN = 'plan';
const CH_SCHEDULE = 'schedule';
const CH_STUDY = 'study';
export const STUDY_PREFIX = 'study|';
export const STUDY_AT = { hour: 8, minute: 15 };
export const SCHED_PREFIX = 'sched|';
export const CATEGORY = 'mentortask'; // letters only: Android category ids
export const SCHED_CATEGORY = 'mentorsched';
export const ACTION_TICK = 'tick';
export const ACTION_WAKE = 'wake';
export const WAKE_ID = 'wake';
export const WAKE_CATEGORY = 'mentorwake';
const CH_WAKE = 'wake';
const START_PREFIX = 'start|';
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
    await Notifications.setNotificationChannelAsync(CH_SCHEDULE, { name: s.channelSchedule, importance: AndroidImportance.HIGH });
    await Notifications.setNotificationChannelAsync(CH_WAKE, { name: s.imUp, importance: AndroidImportance.LOW }); // silent: you are asleep
    await Notifications.setNotificationChannelAsync(CH_STUDY, { name: s.studyNotif, importance: AndroidImportance.DEFAULT });
  }
  await Notifications.setNotificationCategoryAsync(CATEGORY, [
    { identifier: ACTION_DONE, buttonTitle: s.done, options: { opensAppToForeground: false } },
    { identifier: ACTION_SNOOZE, buttonTitle: s.snoozeDay, options: { opensAppToForeground: false } },
  ]);
  await Notifications.setNotificationCategoryAsync(SCHED_CATEGORY, [
    { identifier: ACTION_TICK, buttonTitle: s.tickAction, options: { opensAppToForeground: false } },
  ]);
  await Notifications.setNotificationCategoryAsync(WAKE_CATEGORY, [
    { identifier: ACTION_WAKE, buttonTitle: s.imUp, options: { opensAppToForeground: false } },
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

// Expo counts weekdays from Sunday = 1; the schedule from Monday = 0.
const expoWeekday = (d: number) => (d === 6 ? 1 : d + 2);

// Replace every schedule reminder with the ones for `items`. Returns how many were set.
export async function applySchedule(items: Item[], opts: { on: boolean; hourly: boolean; lead: number }): Promise<number> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    all.filter((n) => n.identifier.startsWith(SCHED_PREFIX) || n.identifier === WAKE_ID).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  if (!opts.on || !items.length || !(await hasPermission())) return 0;
  if (usesWake(items)) return applyWakeDay(items, opts);
  const s = deviceStrings();
  const list = reminders(items, { hourly: opts.hourly, lead: opts.lead, strings: s });
  for (const r of list) {
    await Notifications.scheduleNotificationAsync({
      identifier: SCHED_PREFIX + r.id,
      content: { title: r.title, body: r.body, categoryIdentifier: SCHED_CATEGORY },
      trigger: {
        type: SchedulableTriggerInputTypes.WEEKLY,
        weekday: expoWeekday(r.day),
        hour: Math.floor(r.minute / 60),
        minute: r.minute % 60,
        ...(Platform.OS === 'android' ? { channelId: CH_SCHEDULE } : {}),
      },
    });
  }
  return list.length;
}

// A schedule counted from waking: only the day that has begun has clock times, so its reminders are
// set one by one for the rest of it. Before "I'm up" nothing is set and nothing rings.
async function applyWakeDay(items: Item[], opts: { hourly: boolean; lead: number }): Promise<number> {
  const w = store.getWake(), now = Date.now(), s = deviceStrings();
  if (!isAwake(w, now)) return 0;
  const set = (r: Pick<Reminder, 'title' | 'body'>, id: string, when: number, category: string, channelId: string, extra = {}) =>
    Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: r.title, body: r.body, categoryIdentifier: category, ...extra },
      trigger: { type: SchedulableTriggerInputTypes.DATE, date: new Date(when), ...(Platform.OS === 'android' ? { channelId } : {}) },
    });
  const list = dayReminders(resolve(items, w), weekday(new Date(`${w.day}T12:00:00`)), { ...opts, strings: s }).filter((r) => timeOf(w, r.minute) > now);
  for (const r of list) await set(r, SCHED_PREFIX + r.id, timeOf(w, r.minute), SCHED_CATEGORY, CH_SCHEDULE);
  // Half an hour after bedtime a silent note with the "I'm up" button waits on the lock screen.
  const bed = bedtime(items, w), ask = bed === null ? 0 : timeOf(w, bed + 30);
  if (ask > now) await set({ title: s.wakeAsk, body: s.wakeAskBody }, WAKE_ID, ask, WAKE_CATEGORY, CH_WAKE, { sticky: true, autoDismiss: false });
  return list.length;
}

/** Right after "I'm up": the day's lessons, and half an hour later the open tasks. */
export async function announceDay(day: StudyDay | null, tasks: { title: string; body: string } | null) {
  await Notifications.dismissNotificationAsync(WAKE_ID).catch(() => {});
  if (!(await hasPermission())) return;
  const say = (id: string, n: { title: string; body: string }, after: number, channelId: string) =>
    Notifications.scheduleNotificationAsync({
      identifier: START_PREFIX + id,
      content: n,
      trigger: { type: SchedulableTriggerInputTypes.DATE, date: new Date(Date.now() + after), ...(Platform.OS === 'android' ? { channelId } : {}) },
    });
  if (day?.lessons.length) await say('study', dayText(day, deviceStrings()), 5000, CH_STUDY);
  if (tasks) await say('tasks', tasks, 30 * 60000, CH_PLAN);
}

// A morning note at 08:15 for each of the next 7 days that has lessons ("Bugün 3 sa çalışma" and one
// line per lesson). Set again after every sync and at start, so the window keeps moving.
export async function applyStudy(plan: Plan, now = new Date()): Promise<number> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    all.filter((n) => n.identifier.startsWith(STUDY_PREFIX)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  // counted from waking, the note comes with "I'm up" instead
  const schedule = store.getActiveSchedule();
  if (!plan.weeks.length || withoutClock(schedule, parseSchedule(schedule).items) || !(await hasPermission())) return 0;
  const s = deviceStrings();
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const date = addDays(dateKey(now), i);
    const found = findDay(plan, date);
    if (!found || !found.day.lessons.length) continue;
    const when = new Date(`${date}T00:00:00`);
    when.setHours(STUDY_AT.hour, STUDY_AT.minute, 0, 0);
    if (when.getTime() <= now.getTime()) continue;
    const { title, body } = dayText(found.day, s);
    await Notifications.scheduleNotificationAsync({
      identifier: STUDY_PREFIX + date,
      content: { title, body },
      trigger: { type: SchedulableTriggerInputTypes.DATE, date: when, ...(Platform.OS === 'android' ? { channelId: CH_STUDY } : {}) },
    });
    n += 1;
  }
  return n;
}
