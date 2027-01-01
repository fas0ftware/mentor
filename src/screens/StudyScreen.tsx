import { useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import type { Strings } from '../lib/i18n';
import { activeDay } from '../day';
import * as store from '../lib/store';
import { heroChanged, takePlanBase } from '../heroState';
import {
  addDays, behind, findDay, findWeek, firstDay, lastDay, parseStudy, progress, streak, toggle, totalMinutes,
  type Lesson,
} from '../lib/study';
import { applyStudy } from '../notifications';
import { hue, type as T, type Colors } from '../theme';
import { Btn } from './TaskCard';

function subjectColor(subject: string, c: Colors): string {
  const s = subject.toLocaleLowerCase('tr');
  if (s.startsWith('yazılım') || s.startsWith('software')) return hue(c, 'blue').fill;
  if (s.startsWith('matematik') || s.startsWith('geometri') || s === 'dgs') return hue(c, 'violet').fill;
  if (s.startsWith('türkçe')) return hue(c, 'pink').fill;
  if (s.startsWith('freelance')) return hue(c, 'amber').fill;
  if (s.startsWith('spor') || s.startsWith('sağlık')) return hue(c, 'green').fill;
  return c.muted;
}

export function StudyScreen({ s, c }: { s: Strings; c: Colors }) {
  const [text, setText] = useState(store.getStudyText);
  const [ticks, setTicks] = useState(store.getStudyTicks);
  const [today, setToday] = useState(() => activeDay());
  const [note, setNote] = useState('');
  const [showProgress, setShowProgress] = useState(false);

  useEffect(() => {
    // A sync in the background may have brought a new plan; the day may have changed.
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') {
        setText(store.getStudyText());
        setTicks(store.getStudyTicks());
        setToday(activeDay());
      }
    });
    return () => sub.remove();
  }, []);

  const plan = useMemo(() => parseStudy(text), [text]);
  const ticked = useMemo(() => new Set(ticks), [ticks]);

  const tick = (id: string) => {
    const next = toggle(ticks, id);
    store.setStudyTicks(next);
    setTicks(next);
    heroChanged();
  };

  const paste = async () => {
    const got = await Clipboard.getStringAsync().catch(() => '');
    const p = parseStudy(got);
    if (!p.weeks.length) {
      setNote(s.studyPasteFailed);
      return;
    }
    store.setStudyText(got);
    takePlanBase(got);
    setText(got);
    setNote(s.studyPasted(p.weeks.length));
    applyStudy(p).catch(() => {});
  };

  if (!plan.weeks.length) {
    return (
      <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page}>
        <Text style={[T.h1, { color: c.text }]}>{s.studyNone}</Text>
        <Text style={[T.body, { color: c.muted }]}>{s.studyNoneHelp}</Text>
        <Btn label={s.studyPaste} c={c} primary onPress={paste} />
        {note ? <Text style={[T.small, { color: c.muted }]}>{note}</Text> : null}
      </ScrollView>
    );
  }

  const first = firstDay(plan);
  const last = lastDay(plan);
  const before = today < first;
  const shown = before ? first : today;
  const found = findDay(plan, shown);
  const week = found?.week ?? findWeek(plan, shown);
  const lessons = found?.day.lessons ?? [];
  const left = totalMinutes(lessons.filter((l) => !ticked.has(l.id)));
  const late = before ? [] : behind(plan, ticked, today);
  const tomorrow = findDay(plan, addDays(shown, 1))?.day.lessons ?? [];
  const run = streak(plan, ticked, today);
  const dateLabel = (d: string) =>
    new Date(`${d}T12:00:00`).toLocaleDateString(s.lang === 'tr' ? 'tr-TR' : undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page}>
      <View style={styles.headRow}>
        <Text style={[T.small, { color: c.muted, flex: 1 }]}>{dateLabel(shown)}</Text>
        {!before ? <Text style={[T.small, { color: run ? hue(c, 'orange').fill : c.muted }]}>{run ? '🔥 ' : ''}{s.studyStreak(run)}</Text> : null}
      </View>
      {week ? <Text style={[T.h1, { color: c.text }]}>{s.studyWeek(week.no, week.title)}</Text> : null}
      {before ? <Text style={[T.body, { color: c.accent }]}>{s.studyBefore(dateLabel(first))}</Text> : null}
      {today > last ? <Text style={[T.body, { color: c.accent }]}>{s.studyAfter}</Text> : null}

      <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line }]}>
        <View style={styles.headRow}>
          <Text style={[T.tiny, styles.label, { color: c.now, flex: 1 }]}>{s.studyToday.toLocaleUpperCase(s.lang === 'tr' ? 'tr' : undefined)}</Text>
          {lessons.length ? (
            <Text style={[T.small, { color: c.muted }]}>{left ? s.studyLeft(left) : '✓'}</Text>
          ) : null}
        </View>
        {lessons.length ? (
          lessons.map((l) => <LessonRow key={l.id} l={l} s={s} c={c} done={ticked.has(l.id)} onPress={before ? undefined : () => tick(l.id)} />)
        ) : (
          <Text style={[T.body, { color: c.muted }]}>{s.studyRest}</Text>
        )}
        {lessons.length && !left ? <Text style={[T.body, { color: c.good, marginTop: 8 }]}>{s.studyAllDone}</Text> : null}
      </View>

      {late.length ? (
        <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line }]}>
          <Text style={[T.tiny, styles.label, { color: c.warn }]}>{s.studyBehind(late.length).toLocaleUpperCase(s.lang === 'tr' ? 'tr' : undefined)}</Text>
          {late.slice(0, 8).map((l) => (
            <LessonRow key={l.id} l={l} s={s} c={c} done={false} onPress={() => tick(l.id)} compact />
          ))}
        </View>
      ) : null}

      {week?.goals.length ? (
        <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line }]}>
          <Text style={[T.tiny, styles.label, { color: c.accent }]}>{s.studyGoals.toLocaleUpperCase(s.lang === 'tr' ? 'tr' : undefined)}</Text>
          {week.goals.map((g, i) => (
            <Text key={i} style={[T.small, { color: c.text, marginBottom: 4 }]}>· {g}</Text>
          ))}
        </View>
      ) : null}

      {tomorrow.length ? (
        <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line }]}>
          <Text style={[T.tiny, styles.label, { color: c.muted }]}>{s.studyTomorrow.toLocaleUpperCase(s.lang === 'tr' ? 'tr' : undefined)}</Text>
          {tomorrow.map((l) => (
            <Text key={l.id} style={[T.small, { color: c.muted }]} numberOfLines={1}>
              <Text style={{ color: subjectColor(l.subject, c), fontWeight: '600' }}>{l.subject}</Text> · {l.text}
            </Text>
          ))}
        </View>
      ) : null}

      <Pressable onPress={() => setShowProgress((v) => !v)} style={[styles.card, { backgroundColor: c.panel, borderColor: c.line }]}>
        <Text style={[T.tiny, styles.label, { color: c.muted }]}>
          {s.studyProgress.toLocaleUpperCase(s.lang === 'tr' ? 'tr' : undefined)} {showProgress ? '▾' : '▸'}
        </Text>
        {showProgress
          ? progress(plan, ticked, today).map((p) => (
              <View key={p.subject} style={{ marginBottom: 8 }}>
                <View style={styles.headRow}>
                  <Text style={[T.small, { color: c.text, flex: 1 }]}>{p.subject}</Text>
                  <Text style={[T.tiny, { color: c.muted }]}>{s.studyDue(p.done, p.due, p.total)}</Text>
                </View>
                <View style={[styles.track, { backgroundColor: c.line }]}>
                  <View style={[styles.fill, { backgroundColor: subjectColor(p.subject, c), width: `${Math.round((p.total ? p.done / p.total : 0) * 100)}%` }]} />
                </View>
              </View>
            ))
          : null}
      </Pressable>

      <Text style={[T.tiny, { color: c.faint }]}>{s.studyFromComputer}</Text>
      <Pressable onPress={paste} hitSlop={8}>
        <Text style={[T.small, { color: c.accent }]}>{s.studyPaste}</Text>
      </Pressable>
      {note ? <Text style={[T.small, { color: c.muted }]}>{note}</Text> : null}
    </ScrollView>
  );
}

function LessonRow({ l, s, c, done, onPress, compact }: {
  l: Lesson; s: Strings; c: Colors; done: boolean; onPress?: () => void; compact?: boolean;
}) {
  const color = subjectColor(l.subject, c);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done, disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderTopColor: c.line }, pressed && { opacity: 0.7 }]}>
      <View style={[styles.box, { borderColor: done ? c.good : color, backgroundColor: done ? c.good : 'transparent' }]}>
        {done ? <Text style={{ color: c.bg, fontWeight: '700', fontSize: 13 }}>✓</Text> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[T.tiny, { color, fontWeight: '700' }]}>
          {l.subject} · {s.minutes(l.minutes)}{compact ? ` · ${l.id.slice(5, 10).split('-').reverse().join('.')}` : ''}
        </Text>
        <Text style={[compact ? T.small : T.body, { color: done ? c.muted : c.text }, done && styles.struck]}>{l.text}</Text>
        {l.file && !compact ? <Text style={[T.tiny, { color: c.faint }]}>{s.studyFile(l.file)}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 40, gap: 12 },
  headRow: { flexDirection: 'row', alignItems: 'center' },
  label: { letterSpacing: 1.2, fontWeight: '700', marginBottom: 6 },
  card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 2 },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, alignItems: 'flex-start' },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  struck: { textDecorationLine: 'line-through' },
  track: { height: 6, borderRadius: 3, marginTop: 4, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
});
