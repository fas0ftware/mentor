import { useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Strings } from '../lib/i18n';
import { dayKey, endOf, fmt, itemsFor, lastWeek, nowAndNext, parseSchedule, SHORT_DAYS, weekday } from '../lib/schedule';
import * as store from '../lib/store';
import { heroChanged } from '../heroState';
import { openTasks } from '../lib/tasks';
import { type as T, type Colors } from '../theme';
import { Btn } from './TaskCard';
import { HeroStrip } from './HeroScreen';

export function TodayScreen({ s, c, goSchedule, goTasks, goHero }: { s: Strings; c: Colors; goSchedule: () => void; goTasks: () => void; goHero: () => void }) {
  const [at, setAt] = useState(() => new Date());
  const [checks, setChecks] = useState<string[]>(() => store.getChecks(dayKey(new Date())));

  useEffect(() => {
    const timer = setInterval(() => setAt(new Date()), 30_000);
    // Ticks made from a notification while the app was in the background.
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') {
        setAt(new Date());
        setChecks(store.getChecks(dayKey(new Date())));
      }
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);

  const items = useMemo(() => parseSchedule(store.getScheduleText()).items, []);
  const today = itemsFor(items, weekday(at));
  const { now, next, progress } = nowAndNext(items, at);
  const minute = at.getHours() * 60 + at.getMinutes();
  const key = dayKey(at);
  const open = store.getPairing() ? openTasks(store.getTasks()) : [];
  const done = today.filter((i) => checks.includes(i.id)).length;

  const date = at.toLocaleDateString(s.lang === 'tr' ? 'tr-TR' : undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  if (!items.length) {
    return (
      <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page}>
        <HeroStrip s={s} c={c} onPress={goHero} />
        <Text style={[T.small, { color: c.muted, marginTop: 12 }]}>{date}</Text>
        <Text style={[T.h1, { color: c.text, marginTop: 4 }]}>{s.noSchedule}</Text>
        <Text style={[T.body, { color: c.muted, marginVertical: 12 }]}>{s.noScheduleHelp}</Text>
        <Btn label={s.goSchedule} c={c} primary onPress={goSchedule} />
        {open.length ? <TasksNote s={s} c={c} n={open.length} onPress={goTasks} /> : null}
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page}>
      <HeroStrip s={s} c={c} onPress={goHero} />
      <View style={[styles.headRow, { marginTop: 12 }]}>
        <Text style={[T.small, { color: c.muted, flex: 1 }]}>{date}</Text>
        {today.length ? <Text style={[T.small, { color: c.muted }]}>{s.doneCount(done, today.length)}</Text> : null}
      </View>

      <View style={[styles.nowCard, { backgroundColor: c.panel, borderColor: c.line }]}>
        <Text style={[T.tiny, styles.label, { color: now ? c.now : c.muted }]}>{s.now.toLocaleUpperCase(s.lang === 'tr' ? 'tr' : undefined)}</Text>
        {now ? (
          <>
            <Text style={[T.hero, { color: c.text }]}>{now.text}</Text>
            <Text style={[T.small, { color: c.muted, marginTop: 6 }]}>
              {fmt(now.start)} – {fmt(endOf(now, today))} · {s.leftMinutes(Math.max(0, endOf(now, today) - minute))}
            </Text>
            <View style={[styles.track, { backgroundColor: c.line }]}>
              <View style={[styles.fill, { backgroundColor: c.now, width: `${Math.round(progress * 100)}%` }]} />
            </View>
          </>
        ) : (
          <Text style={[T.h1, { color: c.text }]}>{next ? s.freeTime : s.dayOver}</Text>
        )}
      </View>

      {next ? (
        <View style={[styles.nextCard, { backgroundColor: c.panel, borderColor: c.line }]}>
          <Text style={[T.tiny, styles.label, { color: c.accent }]}>{s.next.toLocaleUpperCase(s.lang === 'tr' ? 'tr' : undefined)}</Text>
          <Text style={[T.h2, { color: c.text }]}>{next.text}</Text>
          <Text style={[T.small, { color: c.muted }]}>
            {fmt(next.start)} · {s.inMinutes(next.start - minute)}
          </Text>
        </View>
      ) : null}

      {open.length ? <TasksNote s={s} c={c} n={open.length} onPress={goTasks} /> : null}

      <View style={styles.timeline}>
        {today.map((it, idx) => {
          const end = endOf(it, today);
          const past = end <= minute;
          const current = now?.id === it.id;
          const ticked = checks.includes(it.id);
          return (
            <Pressable
              key={it.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: ticked }}
              onPress={() => {
                setChecks(store.toggleCheck(key, it.id));
                heroChanged();
              }}
              style={({ pressed }) => [styles.row, current && { backgroundColor: c.nowSoft }, pressed && { opacity: 0.7 }]}>
              <Text style={[styles.time, { color: current ? c.now : past ? c.faint : c.muted }]}>{fmt(it.start)}</Text>
              <View style={styles.rail}>
                <View style={[styles.lineTop, { backgroundColor: idx > 0 ? c.faint : 'transparent', opacity: 0.45 }]} />
                <View style={[styles.dot, { borderColor: current ? c.now : ticked ? c.good : c.faint, backgroundColor: ticked ? c.good : 'transparent' }]} />
                <View style={[styles.line, { backgroundColor: idx < today.length - 1 ? c.faint : 'transparent', opacity: 0.45 }]} />
              </View>
              <View style={{ flex: 1, paddingVertical: 10 }}>
                <Text style={[T.body, { color: past && !current ? c.muted : c.text }, ticked && styles.struck]}>{it.text}</Text>
                {it.end !== null ? <Text style={[T.tiny, { color: c.faint }]}>{fmt(it.start)}–{fmt(it.end)}</Text> : null}
              </View>
              {ticked ? <Text style={[T.body, { color: c.good }]}>✓</Text> : null}
            </Pressable>
          );
        })}
      </View>

      <WeekStrip s={s} c={c} items={items} at={at} />
    </ScrollView>
  );
}

function WeekStrip({ s, c, items, at }: { s: Strings; c: Colors; items: ReturnType<typeof parseSchedule>['items']; at: Date }) {
  const week = lastWeek(items, store.getAllChecks(), at);
  const names = SHORT_DAYS[s.lang];
  return (
    <View style={[styles.nextCard, { backgroundColor: c.panel, borderColor: c.line, marginTop: 8 }]}>
      <View style={styles.headRow}>
        <Text style={[T.small, { color: c.text, flex: 1, fontWeight: '600' }]}>{s.weekTitle}</Text>
        <Text style={[T.small, { color: c.muted }]}>{s.weekPercent(week.percent)}</Text>
      </View>
      <View style={styles.week} accessibilityLabel={`${s.weekTitle}: ${s.weekPercent(week.percent)}`}>
        {week.days.map((d) => {
          const p = d.total ? d.done / d.total : 0;
          return (
            <View key={d.key} style={styles.weekDay}>
              <View style={[styles.weekTrack, { backgroundColor: c.line }]}>
                <View style={[styles.weekFill, { backgroundColor: c.accent, height: `${Math.round(p * 100)}%` }]} />
              </View>
              <Text style={[T.tiny, { color: d.key === dayKey(at) ? c.text : c.muted }]}>{names[d.day]}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function TasksNote({ s, c, n, onPress }: { s: Strings; c: Colors; n: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.nextCard, { backgroundColor: c.panel, borderColor: c.line, flexDirection: 'row', alignItems: 'center' }]}>
      <Text style={[T.body, { color: c.text, flex: 1 }]}>{s.openTasks(n)}</Text>
      <Text style={[T.h2, { color: c.accent }]}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 40, gap: 12 },
  headRow: { flexDirection: 'row', alignItems: 'center' },
  label: { letterSpacing: 1.2, fontWeight: '700', marginBottom: 6 },
  nowCard: { borderWidth: 1, borderRadius: 14, padding: 20 },
  nextCard: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 2 },
  track: { height: 6, borderRadius: 3, marginTop: 14, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  timeline: { marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 8, borderRadius: 4 },
  time: { width: 48, fontSize: 15, fontVariant: ['tabular-nums'], paddingTop: 12 },
  rail: { width: 14, alignItems: 'center', alignSelf: 'stretch' },
  lineTop: { width: 2, height: 14 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  line: { width: 2, flex: 1 },
  struck: { textDecorationLine: 'line-through' },
  week: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, gap: 6 },
  weekDay: { flex: 1, alignItems: 'center', gap: 4 },
  weekTrack: { width: 10, height: 44, borderRadius: 5, overflow: 'hidden', justifyContent: 'flex-end' },
  weekFill: { width: 10, borderRadius: 5 },
});
