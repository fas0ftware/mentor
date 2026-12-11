import { useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Task } from '../lib/iris';
import type { Strings } from '../lib/i18n';
import * as store from '../lib/store';
import { openTasks, sortTasks } from '../lib/tasks';
import { act, syncNow, type SyncResult } from '../sync';
import type { Colors } from '../theme';
import { TaskCard } from './TaskCard';

export function TasksScreen({ s, c, onSettings }: { s: Strings; c: Colors; onSettings: () => void }) {
  const paired = store.getPairing() !== null;
  const [tasks, setTasks] = useState<Task[]>(store.getTasks());
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState('');
  const [showOther, setShowOther] = useState(false);

  const apply = useCallback((r: SyncResult) => {
    setTasks(r.tasks);
    setError(r.ok ? '' : r.error);
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    apply(await syncNow());
    setRefreshing(false);
  }, [apply]);

  useEffect(() => {
    if (!paired) return;
    // On open and whenever the app comes back to the front.
    syncNow().then(apply);
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') syncNow().then(apply);
    });
    return () => sub.remove();
  }, [apply, paired]);

  const onAct = async (key: string, what: 'done' | 'snooze' | 'reopen', hours?: number) => {
    setBusy(key);
    try {
      const r = await act(key, what, hours);
      setTasks(r.tasks);
      setError(r.ok ? '' : r.error);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'unreachable');
    } finally {
      setBusy('');
    }
  };

  const open = openTasks(tasks);
  const other = sortTasks(tasks.filter((t) => t.state !== 'open'));
  const synced = store.getSynced();
  const status = store.getStatus();

  if (!paired) {
    return (
      <View style={[styles.page, { backgroundColor: c.bg, flex: 1 }]}>
        <Text style={[styles.h1, { color: c.text }]}>{s.tabTasks}</Text>
        <Text style={[styles.empty, { color: c.muted, textAlign: 'left' }]}>{s.notPaired}</Text>
        <Pressable accessibilityRole="button" onPress={onSettings}>
          <Text style={{ color: c.accent, fontSize: 16, fontWeight: '600' }}>{s.tabSettings} ›</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={styles.page}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.h1, { color: c.text }]}>{s.planTitle(open.length)}</Text>
          <Text style={[styles.muted, { color: c.muted }]}>
            {synced ? s.updated(new Date(synced).toLocaleTimeString(undefined, { timeStyle: 'short' })) : s.appTagline}
            {status?.plan_at ? ` · ${s.planAt(status.plan_at)}` : ''}
          </Text>
        </View>
      </View>
      {error ? (
        <Text style={[styles.banner, { color: error === 'unauthorized' ? c.bad : c.warn, borderColor: c.line, backgroundColor: c.panel }]}>
          {error === 'unauthorized' ? s.unauthorized : s.offline}
        </Text>
      ) : null}
      {open.map((t) => (
        <TaskCard key={t.key} task={t} s={s} c={c} busy={busy === t.key} onAct={(w, h) => onAct(t.key, w, h)} />
      ))}
      {!open.length ? <Text style={[styles.empty, { color: c.muted }]}>{s.nothingOpen}</Text> : null}
      {other.length ? (
        <Pressable onPress={() => setShowOther(!showOther)} style={styles.otherHead}>
          <Text style={[styles.muted, { color: c.muted }]}>{showOther ? '▾ ' : '▸ '}{s.otherTitle(other.length)}</Text>
        </Pressable>
      ) : null}
      {showOther
        ? other.map((t) => <TaskCard key={t.key} task={t} s={s} c={c} busy={busy === t.key} onAct={(w, h) => onAct(t.key, w, h)} />)
        : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 40 },
  top: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12, gap: 12 },
  h1: { fontSize: 24, fontWeight: '700' },
  muted: { fontSize: 13, marginTop: 2 },
  banner: { borderWidth: 1, borderRadius: 14, padding: 10, marginBottom: 10, fontSize: 14 },
  empty: { fontSize: 15, textAlign: 'center', marginVertical: 32 },
  otherHead: { paddingVertical: 10 },
});
