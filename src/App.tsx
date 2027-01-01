import { useEffect, useState } from 'react';
import { AppState, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { registerBackground } from './background';
import { deviceStrings } from './lib/i18n';
import * as store from './lib/store';
import { openTasks } from './lib/tasks';
import { configureNotifications } from './notifications';
import { reapplyAll } from './day';
import { ScheduleScreen } from './screens/ScheduleScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { StudyScreen } from './screens/StudyScreen';
import { TasksScreen } from './screens/TasksScreen';
import { TodayScreen } from './screens/TodayScreen';
import { WorkScreen } from './screens/WorkScreen';
import { HealthScreen } from './screens/HealthScreen';
import { HeroScreen } from './screens/HeroScreen';
import { Avatar } from './screens/Avatar';
import { syncNow } from './sync';
import { currentHero, heroChanged, lookOf, useHero } from './heroState';
import { titleIndex } from './lib/hero';
import { hue, mono, sans, sansBold } from './theme';
import { useColors, type Colors } from './theme';

type Tab = 'today' | 'hero' | 'health' | 'study' | 'schedule' | 'tasks' | 'settings';
const ICONS: Record<Tab, string> = { today: '◷', hero: '⚔', health: '♥', study: '✎', schedule: '☰', tasks: '✓', settings: '⚙' };
// Each tab has its colour when it is open.
const TAB_HUE: Record<Tab, string> = { today: 'blue', hero: 'violet', health: 'red', study: 'pink', schedule: 'amber', tasks: 'orange', settings: 'slate' };

// A new plan or schedule from the computer arrives by opening the app, whatever the tab.
const refresh = () => {
  if (store.getPairing()) syncNow().then(heroChanged).catch((e) => console.warn('sync', e));
};

export default function App() {
  const s = deviceStrings();
  const [prefs, setPrefsState] = useState(store.getPrefs);
  const c = useColors(prefs.theme);
  const [tab, setTab] = useState<Tab>('today');
  const [editing, setEditing] = useState(false); // the schedule tab: its day, or its editor
  const [, setPairedTick] = useState(0);

  useEffect(() => {
    // Channels first, then background work; reminders are set again in case the system dropped them.
    configureNotifications()
      .then(registerBackground)
      .then(reapplyAll)
      .then(refresh)
      .catch((e) => console.warn('setup', e));
    const sub = AppState.addEventListener('change', (st) => st === 'active' && refresh());
    return () => sub.remove();
  }, []);

  const onPrefs = (p: store.Prefs) => {
    store.setPrefs(p);
    setPrefsState(p);
    reapplyAll().catch((e) => console.warn('reminders', e));
  };

  const badge = store.getPairing() ? openTasks(store.getTasks()).length : 0;
  const labels: Record<Tab, string> = { today: s.tabToday, hero: s.tabHero, health: s.tabHealth, study: s.tabStudy, schedule: s.tabSchedule, tasks: s.tabTasks, settings: s.tabSettings };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'left', 'right']}>
        <StatusBar style={c.isDark ? 'light' : 'dark'} />
        <View style={{ flex: 1 }}>
          {tab === 'today' ? <WorkScreen s={s} c={c} goTasks={() => setTab('tasks')} goHero={() => setTab('hero')} /> : null}
          {tab === 'hero' ? <HeroScreen s={s} c={c} /> : null}
          {tab === 'health' ? <HealthScreen s={s} c={c} /> : null}
          {tab === 'study' ? <StudyScreen s={s} c={c} /> : null}
          {tab === 'schedule' && !editing ? <TodayScreen s={s} c={c} goSchedule={() => setEditing(true)} /> : null}
          {tab === 'schedule' && editing ? <ScheduleScreen s={s} c={c} prefs={prefs} /> : null}
          {tab === 'tasks' ? <TasksScreen s={s} c={c} onSettings={() => setTab('settings')} /> : null}
          {tab === 'settings' ? (
            <SettingsScreen s={s} c={c} prefs={prefs} onPrefs={onPrefs} onPaired={() => setPairedTick((n) => n + 1)} />
          ) : null}
        </View>
      </SafeAreaView>
      <SafeAreaView edges={['bottom']} style={{ backgroundColor: c.panel }}>
        <View style={[styles.bar, { borderTopColor: c.line, backgroundColor: c.panel }]}>
          {(Object.keys(ICONS) as Tab[]).filter((t) => t !== 'schedule' || prefs.clock).map((t) => (
            <TabButton key={t} c={c} hueName={TAB_HUE[t]} active={tab === t} icon={ICONS[t]} label={labels[t]} badge={t === 'tasks' ? badge : 0} onPress={() => { setTab(t); setEditing(false); }} />
          ))}
          {/* Light/dark switch on every screen; saved in the app's settings like the choice in Settings. */}
          <ThemeButton c={c} label={s.themeOpt[c.isDark ? 'light' : 'dark']} onPress={() => onPrefs({ ...prefs, theme: c.isDark ? 'light' : 'dark' })} />
        </View>
      </SafeAreaView>
      <LevelUp s={s} c={c} />
    </SafeAreaProvider>
  );
}

// "LEVEL UP!" once, when the level went up or the class changed since it was last shown. Going down
// (XP lost to missed days) is only remembered, not announced.
function LevelUp({ s, c }: { s: ReturnType<typeof deviceStrings>; c: Colors }) {
  const h = useHero();
  const clsId = `${h.cls.key}/${h.cls.tier}`;
  const [shown, setShown] = useState<null | { level: boolean; cls: boolean }>(null);
  useEffect(() => {
    const check = () => {
      const now = currentHero();
      const id = `${now.cls.key}/${now.cls.tier}`;
      const seen = store.getHeroSeen();
      const level = now.level > seen.level;
      const cls = seen.cls !== undefined && seen.cls !== id && now.cls.key !== 'potato';
      if (level || cls) setShown({ level, cls });
      if (now.level !== seen.level || seen.cls !== id) store.setHeroSeen({ level: now.level, cls: id });
    };
    check();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && check());
    return () => sub.remove();
  }, [h.level, clsId]);
  if (!shown) return null;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => setShown(null)}>
      <View style={styles.scrim}>
        <View style={[styles.levelCard, { backgroundColor: c.panel, borderColor: c.accent }]}>
          <Text style={[styles.levelTitle, { color: c.accent }]}>{shown.cls ? s.classUp : s.levelUp}</Text>
          <View style={[styles.levelAvatar, { backgroundColor: c.raised, borderColor: c.line }]}>
            <Avatar look={lookOf(h)} size={140} accent={c.accent} />
          </View>
          <Text style={{ color: c.text, fontSize: 20, fontWeight: '700', fontFamily: mono, textAlign: 'center' }}>
            {s.levelUpBody(h.level, s.heroTitles[titleIndex(h.level)])}
          </Text>
          <Text style={{ color: c.muted, fontSize: 15, textAlign: 'center' }}>{s.heroClasses[h.cls.key].names[h.cls.tier]}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setShown(null)}
            style={({ pressed }) => [styles.levelBtn, { backgroundColor: c.accent }, pressed && { opacity: 0.7 }]}>
            <Text style={{ color: c.accentText, fontWeight: '700', fontSize: 16 }}>{s.great}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function ThemeButton({ c, label, onPress }: { c: Colors; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: c.isDark }} accessibilityLabel={label} onPress={onPress} style={styles.tab}>
      <Text style={[styles.icon, { color: c.muted }]}>{c.isDark ? '○' : '●'}</Text>
      <Text style={[styles.tabLabel, { color: c.muted }]}>{label}</Text>
    </Pressable>
  );
}

function TabButton({ c, hueName, active, icon, label, badge, onPress }: { c: Colors; hueName: string; active: boolean; icon: string; label: string; badge: number; onPress: () => void }) {
  const color = active ? hue(c, hueName).fill : c.muted;
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={label} onPress={onPress} style={styles.tab}>
      <View>
        <Text style={[styles.icon, { color }]}>{icon}</Text>
        {badge ? (
          <View style={[styles.badge, { backgroundColor: hue(c, 'red').fill }]}>
            <Text style={[styles.badgeText, { color: hue(c, 'red').on }]}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        ) : null}
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.tabLabel, { color, fontFamily: active ? sansBold : sans }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 6, paddingBottom: 4 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 4, minHeight: 52, justifyContent: 'center' },
  icon: { fontSize: 20, lineHeight: 24 },
  tabLabel: { fontSize: 11, marginTop: 2, fontFamily: sans },
  badge: { position: 'absolute', right: -12, top: -4, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  levelCard: { width: '100%', maxWidth: 360, borderWidth: 2, borderRadius: 16, padding: 22, alignItems: 'center', gap: 12 },
  levelTitle: { fontSize: 28, fontFamily: sansBold, letterSpacing: 0.5, textAlign: 'center' },
  levelAvatar: { borderWidth: 1, borderRadius: 4, padding: 8 },
  levelBtn: { alignSelf: 'stretch', borderRadius: 999, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
});
