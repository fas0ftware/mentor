import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { registerBackground } from './background';
import { deviceStrings } from './lib/i18n';
import { parseSchedule } from './lib/schedule';
import * as store from './lib/store';
import { openTasks } from './lib/tasks';
import { applySchedule, applyStudy, configureNotifications } from './notifications';
import { parseStudy } from './lib/study';
import { ScheduleScreen } from './screens/ScheduleScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { StudyScreen } from './screens/StudyScreen';
import { TasksScreen } from './screens/TasksScreen';
import { TodayScreen } from './screens/TodayScreen';
import { useColors, type Colors } from './theme';

type Tab = 'today' | 'study' | 'schedule' | 'tasks' | 'settings';
const ICONS: Record<Tab, string> = { today: '◷', study: '✎', schedule: '☰', tasks: '✓', settings: '⚙' };

function reapply(prefs: store.Prefs) {
  const items = parseSchedule(store.getScheduleText()).items;
  return applySchedule(items, { on: prefs.scheduleOn, hourly: prefs.hourly, lead: prefs.lead });
}

export default function App() {
  const s = deviceStrings();
  const [prefs, setPrefsState] = useState(store.getPrefs);
  const c = useColors(prefs.theme);
  const [tab, setTab] = useState<Tab>('today');
  const [, setPairedTick] = useState(0);

  useEffect(() => {
    // Channels first, then background work; reminders are set again in case the system dropped them.
    configureNotifications()
      .then(registerBackground)
      .then(() => reapply(store.getPrefs()))
      .then(() => applyStudy(parseStudy(store.getStudyText())))
      .catch((e) => console.warn('setup', e));
  }, []);

  const onPrefs = (p: store.Prefs) => {
    store.setPrefs(p);
    setPrefsState(p);
    reapply(p).catch((e) => console.warn('reminders', e));
  };

  const badge = store.getPairing() ? openTasks(store.getTasks()).length : 0;
  const labels: Record<Tab, string> = { today: s.tabToday, study: s.tabStudy, schedule: s.tabSchedule, tasks: s.tabTasks, settings: s.tabSettings };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'left', 'right']}>
        <StatusBar style={c.isDark ? 'light' : 'dark'} />
        <View style={{ flex: 1 }}>
          {tab === 'today' ? <TodayScreen s={s} c={c} goSchedule={() => setTab('schedule')} goTasks={() => setTab('tasks')} /> : null}
          {tab === 'study' ? <StudyScreen s={s} c={c} /> : null}
          {tab === 'schedule' ? <ScheduleScreen s={s} c={c} prefs={prefs} /> : null}
          {tab === 'tasks' ? <TasksScreen s={s} c={c} onSettings={() => setTab('settings')} /> : null}
          {tab === 'settings' ? (
            <SettingsScreen s={s} c={c} prefs={prefs} onPrefs={onPrefs} onPaired={() => setPairedTick((n) => n + 1)} />
          ) : null}
        </View>
      </SafeAreaView>
      <SafeAreaView edges={['bottom']} style={{ backgroundColor: c.panel }}>
        <View style={[styles.bar, { borderTopColor: c.line, backgroundColor: c.panel }]}>
          {(Object.keys(ICONS) as Tab[]).map((t) => (
            <TabButton key={t} c={c} active={tab === t} icon={ICONS[t]} label={labels[t]} badge={t === 'tasks' ? badge : 0} onPress={() => setTab(t)} />
          ))}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function TabButton({ c, active, icon, label, badge, onPress }: { c: Colors; active: boolean; icon: string; label: string; badge: number; onPress: () => void }) {
  const color = active ? c.accent : c.muted;
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={label} onPress={onPress} style={styles.tab}>
      <View>
        <Text style={[styles.icon, { color }]}>{icon}</Text>
        {badge ? (
          <View style={[styles.badge, { backgroundColor: c.now }]}>
            <Text style={[styles.badgeText, { color: c.bg }]}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[styles.tabLabel, { color, fontWeight: active ? '700' : '500' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 6, paddingBottom: 4 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 4, minHeight: 52, justifyContent: 'center' },
  icon: { fontSize: 20, lineHeight: 24 },
  tabLabel: { fontSize: 12, marginTop: 2 },
  badge: { position: 'absolute', right: -12, top: -4, minWidth: 18, height: 18, borderRadius: 3, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { fontSize: 11, fontWeight: '700' },
});
