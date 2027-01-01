import { useEffect, useState } from 'react';
import { Alert, AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Strings } from '../lib/i18n';
import { activeDay, moveDay, scheduleItems, startDay } from '../day';
import { dayKey, endOf, fmt, itemsFor, lastWeek, nowIn, SHORT_DAYS, timeText, weekday, type Item } from '../lib/schedule';
import { bedtime, isAwake, minuteOf, resolve, usesWake } from '../lib/wake';
import * as store from '../lib/store';
import { heroChanged } from '../heroState';
import { openTasks } from '../lib/tasks';
import { type as T, type Colors } from '../theme';
import { Btn } from './TaskCard';
import { HeroStrip } from './HeroScreen';

export function TodayScreen({ s, c, goSchedule, goTasks, goHero }: { s: Strings; c: Colors; goSchedule: () => void; goTasks: () => void; goHero: () => void }) {
  const [at, setAt] = useState(() => new Date());
  const [checks, setChecks] = useState<string[]>(() => store.getChecks(activeDay()));
  const [items, setItems] = useState(scheduleItems);
  const [wake, setWake] = useState(store.getWake);

  useEffect(() => {
    const timer = setInterval(() => setAt(new Date()), 30_000);
    // Ticks made from a notification while the app was in the background.
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') {
        setAt(new Date());
        setItems(scheduleItems());
        setWake(store.getWake()); // the "I'm up" button of the notification
        setChecks(store.getChecks(activeDay()));
      }
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);

  const fromWake = usesWake(items);
  const up = fromWake && isAwake(wake, at.getTime()) ? wake : null;
  const key = up ? up.day : dayKey(at);
  const date0 = up ? new Date(`${up.day}T12:00:00`) : at;
  const plain = itemsFor(items, weekday(date0));
  const today = up ? resolve(items, up) : plain;
  const minute = up ? minuteOf(up, at.getTime()) : at.getHours() * 60 + at.getMinutes();
  const { now, next, progress } = nowIn(today, minute);
  const bed = up ? bedtime(items, up) : null;

  const changed = (w: typeof wake) => {
    setWake(w);
    setAt(new Date());
    setChecks(store.getChecks(activeDay()));
    heroChanged();
  };
  const rise = (minutesAgo: number) => startDay(Date.now() - minutesAgo * 60000).then(changed).catch((e) => console.warn('wake', e));
  const move = (minutes: number) => moveDay(minutes).then(changed).catch((e) => console.warn('wake', e));
  const again = () => Alert.alert(s.upAgain, s.upAgainSure, [{ text: s.cancel, style: 'cancel' }, { text: s.imUp, onPress: () => rise(0) }]);
  const open = store.getPairing() ? openTasks(store.getTasks()) : [];
  const done = today.filter((i) => checks.includes(i.id)).length;

  const date = date0.toLocaleDateString(s.lang === 'tr' ? 'tr-TR' : undefined, { weekday: 'long', day: 'numeric', month: 'long' });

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

  const rising = (
    <View style={[styles.nowCard, { backgroundColor: c.panel, borderColor: c.accent, gap: 12 }]}>
      <Text style={[T.h1, { color: c.text }]}>{s.wakeTitle}</Text>
      <Text style={[T.small, { color: c.muted }]}>{s.wakeHelp}</Text>
      <Pressable accessibilityRole="button" onPress={() => rise(0)} style={({ pressed }) => [styles.up, { backgroundColor: c.accent }, pressed && { opacity: 0.7 }]}>
        <Text style={[T.h1, { color: c.accentText }]}>{s.imUp}</Text>
      </Pressable>
      <Btn label={s.upHalfAgo} c={c} onPress={() => rise(30)} />
    </View>
  );
  const log = store.getWakeLog();
  const wakings = Object.keys(log).sort().slice(-7).map((d) => fmt(minuteOf({ day: d, at: log[d] }, log[d])));

  // Not up yet: the button, and what the day will hold, without clock times.
  if (fromWake && !up) {
    return (
      <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page}>
        <HeroStrip s={s} c={c} onPress={goHero} />
        <Text style={[T.small, { color: c.muted, marginTop: 12 }]}>{date}</Text>
        {rising}
        {wakings.length > 1 ? <Text style={[T.small, { color: c.muted }]}>{s.wakeTimes(wakings.join(', '))}</Text> : null}
        <View style={styles.timeline}>
          {plain.map((it) => (
            <View key={it.id} style={[styles.row, { paddingVertical: 8 }]}>
              <Text style={[styles.time, { width: 92, paddingTop: 2, color: c.muted }]}>{timeText(it)}</Text>
              <Text style={[T.body, { color: c.text, flex: 1 }]}>{it.text}</Text>
            </View>
          ))}
        </View>
        {open.length ? <TasksNote s={s} c={c} n={open.length} onPress={goTasks} /> : null}
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page}>
      <HeroStrip s={s} c={c} onPress={goHero} />
      {up && bed !== null && minute >= bed ? rising : null}
      <View style={[styles.headRow, { marginTop: 12 }]}>
        <Text style={[T.small, { color: c.muted, flex: 1 }]}>{date}</Text>
        {today.length ? <Text style={[T.small, { color: c.muted }]}>{s.doneCount(done, today.length)}</Text> : null}
      </View>

      {up ? (
        <View style={{ gap: 8 }}>
          <Text style={[T.small, { color: c.text }]}>{s.wokeAt(fmt(minuteOf(up, up.at)), s.leftMinutes(Math.max(0, minute - minuteOf(up, up.at))).replace(/ (kaldı|left)$/, ''))}</Text>
          <View style={styles.moveRow}>
            <Btn label={s.earlier} c={c} onPress={() => move(-15)} />
            <Btn label={s.later} c={c} onPress={() => move(15)} />
          </View>
        </View>
      ) : null}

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

      <WeekStrip s={s} c={c} items={items} at={date0} />
      {up && !(bed !== null && minute >= bed) ? <Btn label={s.upAgain} c={c} onPress={again} /> : null}
    </ScrollView>
  );
}

function WeekStrip({ s, c, items, at }: { s: Strings; c: Colors; items: Item[]; at: Date }) {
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
  up: { minHeight: 72, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  moveRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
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
