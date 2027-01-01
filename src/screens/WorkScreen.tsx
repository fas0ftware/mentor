// The first tab: pick an area, say what you did and for how long. No clock times anywhere.
import { useEffect, useMemo, useState } from 'react';
import { Alert, AppState, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { activeDay } from '../day';
import { heroChanged, onChanged } from '../heroState';
import type { Strings } from '../lib/i18n';
import * as store from '../lib/store';
import { addDays, parseStudy } from '../lib/study';
import { openTasks } from '../lib/tasks';
import { AREA_HUE, AREAS, minutesBy, nextLessons, planned, typedMinutes, weekDays, type Area } from '../lib/work';
import { hue, sansSemiBold, type as T, type Colors } from '../theme';
import { Counter } from './HealthScreen';
import { HeroStrip } from './HeroScreen';

const QUICK = [15, 30, 45, 60, 90, 120];

export function WorkScreen({ s, c, goTasks, goHero }: { s: Strings; c: Colors; goTasks: () => void; goHero: () => void }) {
  const [today, setToday] = useState(() => activeDay());
  const [yesterday, setYesterday] = useState(false);
  const [area, setArea] = useState<Area>('software');
  const [log, setLog] = useState(store.getWork);
  const [ticks, setTicks] = useState(store.getStudyTicks);
  const [planText, setPlanText] = useState(store.getStudyText);
  const [fuel, setFuel] = useState(store.getFuel);
  const [pick, setPick] = useState<string | null>(null); // the lesson chosen; null = own words
  const [text, setText] = useState('');
  const [hours, setHours] = useState('');
  const [mins, setMins] = useState('');
  const [done, setDone] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    const load = () => {
      setToday(activeDay());
      setPlanText(store.getStudyText()); // a sync may have brought a new plan
      setTicks(store.getStudyTicks());
    };
    const off = onChanged(load);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && load());
    return () => {
      off();
      sub.remove();
    };
  }, []);

  const day = yesterday ? addDays(today, -1) : today;
  const plan = useMemo(() => parseStudy(planText), [planText]);
  const ticked = useMemo(() => new Set(ticks), [ticks]);
  const lessons = nextLessons(plan, ticked, area, day);
  const lesson = lessons.find((l) => l.id === pick);
  const diet = area === 'diet';
  const color = hue(c, AREA_HUE[area]);
  const upper = (t: string) => t.toLocaleUpperCase(s.lang === 'tr' ? 'tr' : undefined);

  const entries = log.filter((w) => w.day === day);
  const dayMinutes = entries.reduce((t, w) => t + w.minutes, 0);
  const week = weekDays(day);
  const sum = minutesBy(log, week);
  const goal = planned(plan, week);
  const rows = AREAS.filter((a) => a !== 'diet' && (sum[a] > 0 || goal[a] > 0));
  const open = store.getPairing() ? openTasks(store.getTasks()) : [];

  const clear = () => {
    setPick(null);
    setText('');
    setHours('');
    setMins('');
    setDone(false);
  };
  const choose = (a: Area) => {
    setArea(a);
    clear();
    setNote('');
  };
  const quick = (m: number) => {
    setHours(m >= 60 ? String(Math.floor(m / 60)) : '');
    setMins(m % 60 ? String(m % 60) : '');
  };
  const setTick = (id: string, on: boolean) => {
    const rest = store.getStudyTicks().filter((x) => x !== id);
    store.setStudyTicks(on ? [...rest, id] : rest);
    setTicks(store.getStudyTicks());
  };
  const saved = (message: string) => {
    setLog(store.getWork());
    heroChanged();
    setNote(message);
  };

  const save = (ok?: boolean) => {
    const own = text.trim();
    const minutes = diet ? 0 : typedMinutes(hours, mins);
    if (minutes === null) return setNote(s.workNeedTime);
    if (diet && ok === undefined && !own && !lesson) return setNote(s.workNeedMeal);
    const finished = diet || done; // a diet line of the plan is a single thing to do
    const what = [lesson?.text, own].filter(Boolean).join(' · ') || (ok === undefined ? s.areas[area] : ok ? s.dietKept : s.dietNotKept);
    store.addWork({ day, area, minutes, text: what, ...(lesson ? { lesson: lesson.id, done: finished } : {}), ...(ok === undefined ? {} : { ok }) });
    if (lesson && finished) setTick(lesson.id, true);
    clear();
    saved(diet ? s.workSavedMeal : s.workSaved(s.areas[area], s.duration(minutes)));
  };

  const remove = (id: string) => {
    const w = log.find((x) => x.id === id);
    if (!w) return;
    Alert.alert(s.workDelete, w.text, [
      { text: s.cancel, style: 'cancel' },
      { text: s.workDelete, style: 'destructive', onPress: () => {
        store.removeWork(id);
        if (w.lesson && w.done) setTick(w.lesson, false);
        saved('');
      } },
    ]);
  };

  const f = fuel[day] ?? { water: 0, mineral: 0, salt: 0 };
  const bump = (key: 'water' | 'mineral' | 'salt', max: number) => {
    store.setFuel(day, { ...f, [key]: (f[key] + 1) % (max + 1) });
    setFuel(store.getFuel());
  };
  const date = new Date(`${day}T12:00:00`).toLocaleDateString(s.lang === 'tr' ? 'tr-TR' : undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  const input = [styles.input, { color: c.text, borderColor: c.line, backgroundColor: c.code }];

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <HeroStrip s={s} c={c} onPress={goHero} />
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={[T.small, { color: c.muted }]}>{date}</Text>
          <Text style={[T.h1, { color: c.text }]}>{dayMinutes ? s.duration(dayMinutes) : s.workNothing}</Text>
        </View>
        <Chip c={c} label={s.today} on={!yesterday} onPress={() => { setYesterday(false); clear(); }} />
        <Chip c={c} label={s.yesterday} on={yesterday} onPress={() => { setYesterday(true); clear(); }} />
      </View>

      <View style={styles.wrap}>
        {AREAS.map((a) => <Chip key={a} c={c} tab label={s.areas[a]} hueName={AREA_HUE[a]} on={a === area} onPress={() => choose(a)} />)}
      </View>

      <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line, borderTopColor: color.fill }]}>
        {lessons.length || !diet ? <Text style={[T.tiny, { color: color.fill }]}>{upper(s.workWhat)}</Text> : null}
        {lessons.map((l) => {
          const on = l.id === pick;
          return (
            <Pressable key={l.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { setPick(on ? null : l.id); setDone(false); }}
              style={({ pressed }) => [styles.option, { borderColor: on ? color.fill : c.line, borderWidth: on ? 2 : 1, margin: on ? 0 : 1 }, pressed && { opacity: 0.7 }]}>
              <Text style={[T.body, { color: c.text }]} numberOfLines={on ? undefined : 2}>{l.text}</Text>
              {on && l.file ? <Text style={[T.small, { color: c.muted }]}>{s.studyFile(l.file)}</Text> : null}
            </Pressable>
          );
        })}
        {diet ? <Text style={[T.tiny, { color: color.fill }]}>{upper(s.dietMeal)}</Text> : null}
        <TextInput value={text} onChangeText={setText} placeholder={diet ? s.dietPlaceholder : lessons.length ? s.workOwn : s.workOwnOnly} placeholderTextColor={c.faint} maxLength={300} multiline style={input} />

        {diet ? (
          <>
            <Big c={c} color={color} label={s.dietAdd} onPress={() => save()} />
            <Text style={[T.tiny, { color: color.fill, marginTop: 6 }]}>{upper(s.dietDay)}</Text>
            <View style={styles.wrap}>
              <Chip c={c} label={`✓ ${s.dietKept}`} on={entries.some((w) => w.ok === true)} hueName="green" onPress={() => save(true)} />
              <Chip c={c} label={s.dietNotKept} on={entries.some((w) => w.ok === false)} hueName="slate" onPress={() => save(false)} />
            </View>
            <View style={styles.wrap}>
              <Counter c={c} color="blue" label={s.hWater} value={`${f.water}/10`} on={f.water > 0} onPress={() => bump('water', 10)} />
              <Counter c={c} color="teal" label={s.hMineral} value={`${f.mineral}/2`} on={f.mineral > 0} onPress={() => bump('mineral', 2)} />
              <Counter c={c} color="slate" label={s.hSalt} value={f.salt ? '✓' : '–'} on={f.salt > 0} onPress={() => bump('salt', 1)} />
            </View>
          </>
        ) : (
          <>
            <Text style={[T.tiny, { color: color.fill, marginTop: 6 }]}>{upper(s.workHowLong)}</Text>
            <View style={styles.row}>
              <TextInput accessibilityLabel={s.hoursLabel} value={hours} onChangeText={setHours} placeholder="0" placeholderTextColor={c.faint} keyboardType="decimal-pad" maxLength={5} style={[input, styles.number]} />
              <Text style={[T.body, { color: c.text }]}>{s.hoursLabel}</Text>
              <TextInput accessibilityLabel={s.minutesLabel} value={mins} onChangeText={setMins} placeholder="0" placeholderTextColor={c.faint} keyboardType="number-pad" maxLength={3} style={[input, styles.number]} />
              <Text style={[T.body, { color: c.text }]}>{s.minutesLabel}</Text>
            </View>
            <View style={styles.wrap}>
              {QUICK.map((m) => <Chip key={m} c={c} label={s.duration(m)} on={typedMinutes(hours, mins) === m} onPress={() => quick(m)} />)}
            </View>
            {lesson ? (
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} onPress={() => setDone(!done)} style={[styles.row, { minHeight: 44 }]}>
                <View style={[styles.box, { borderColor: color.fill, backgroundColor: done ? color.fill : 'transparent' }]}>
                  {done ? <Text style={{ color: color.on, fontSize: 14, fontFamily: sansSemiBold, lineHeight: 18 }}>✓</Text> : null}
                </View>
                <Text style={[T.body, { color: c.text, flex: 1 }]}>{s.workFinished}</Text>
              </Pressable>
            ) : null}
            <Big c={c} color={color} label={s.workSave} onPress={() => save()} />
          </>
        )}
        {note ? <Text accessibilityLiveRegion="polite" style={[T.small, { color: c.text }]}>{note}</Text> : null}
      </View>

      {entries.length ? (
        <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line, borderTopColor: c.line }]}>
          <Text style={[T.tiny, { color: c.muted }]}>{upper(yesterday ? s.workDayYesterday : s.workDay)}</Text>
          {entries.map((w) => (
            <View key={w.id} style={[styles.entry, { borderTopColor: c.line }]}>
              <View style={{ flex: 1 }}>
                <Text style={[T.small, { color: hue(c, AREA_HUE[w.area]).fill, fontFamily: sansSemiBold }]}>
                  {s.areas[w.area]}{w.minutes ? ` · ${s.duration(w.minutes)}` : ''}{w.done ? ' ✓' : ''}
                </Text>
                <Text style={[T.small, { color: c.text }]}>{w.text}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`${s.workDelete}: ${w.text}`} onPress={() => remove(w.id)} style={styles.x}>
                <Text style={{ color: c.muted, fontSize: 20 }}>×</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {rows.length ? (
        <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line, borderTopColor: c.line }]}>
          <Text style={[T.tiny, { color: c.muted }]}>{upper(s.workWeek)}</Text>
          {rows.map((a) => (
            <Pressable key={a} onPress={() => choose(a)} style={{ paddingVertical: 4 }}>
              <View style={styles.row}>
                <Text style={[T.small, { color: c.text, flex: 1 }]}>{s.areas[a]}</Text>
                <Text style={[T.small, { color: c.muted }]}>{goal[a] ? s.ofPlan(s.duration(sum[a]), s.duration(goal[a])) : s.duration(sum[a])}</Text>
              </View>
              <View style={[styles.track, { backgroundColor: c.line }]}>
                <View style={[styles.track, { marginTop: 0, backgroundColor: hue(c, AREA_HUE[a]).fill, width: `${goal[a] ? Math.min(100, Math.round((100 * sum[a]) / goal[a])) : 100}%` }]} />
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}

      {open.length ? (
        <Pressable onPress={goTasks} style={[styles.card, styles.row, { backgroundColor: c.panel, borderColor: c.line, borderTopColor: c.line }]}>
          <Text style={[T.body, { color: c.text, flex: 1 }]}>{s.openTasks(open.length)}</Text>
          <Text style={[T.h2, { color: c.accent }]}>›</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

function Chip({ c, label, on, onPress, hueName, tab }: { c: Colors; label: string; on: boolean; onPress: () => void; hueName?: string; tab?: boolean }) {
  const h = hueName ? hue(c, hueName) : { fill: c.accent, on: c.accentText };
  return (
    <Pressable accessibilityRole={tab ? 'tab' : 'button'} accessibilityState={{ selected: on }} onPress={onPress}
      style={({ pressed }) => [styles.chip, { borderColor: on || tab ? h.fill : c.line, backgroundColor: on ? h.fill : 'transparent' }, pressed && { opacity: 0.7 }]}>
      <Text style={[T.small, { color: on ? h.on : c.text, fontFamily: sansSemiBold }]}>{label}</Text>
    </Pressable>
  );
}

function Big({ c, color, label, onPress }: { c: Colors; color: { fill: string; on: string }; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.big, { backgroundColor: color.fill }, pressed && { opacity: 0.7 }]}>
      <Text style={[T.h2, { color: color.on }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 40, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { borderWidth: 1, borderTopWidth: 3, borderRadius: 14, padding: 16, gap: 10 },
  chip: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  option: { borderRadius: 10, padding: 12 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, minHeight: 48 },
  number: { width: 76, fontSize: 20, textAlign: 'center' },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  big: { borderRadius: 12, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8 },
  x: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, marginTop: 4, overflow: 'hidden' },
});
