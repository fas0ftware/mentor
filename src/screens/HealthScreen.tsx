// The Health tab (0.9): smoking (quit counter, money, the body's milestones, a 4-minute craving
// helper), fasting (now fasting / eating, the 36-hour Sundays, a "dizzy" button that says to break
// the fast), water/mineral/salt for today, and weight toward the target.
import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { currentHealth, heroChanged } from '../heroState';
import { activeDay } from '../day';
import { wakeOn } from '../lib/wake';
import { dayOf, fasting, longFast, parseHealth, smoking, span, weightSummary } from '../lib/health';
import type { Strings } from '../lib/i18n';
import * as store from '../lib/store';
import { hue, mono, sansBold, type as T, type Colors } from '../theme';
import { Btn } from './TaskCard';

const hhmm = (t: number) => {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export function HealthScreen({ s, c }: { s: Strings; c: Colors }) {
  const [now, setNow] = useState(() => Date.now());
  const [settingsText, setSettingsText] = useState(store.getHealthText);
  const [settings, setSettings] = useState(() => currentHealth());
  const [note, setNote] = useState('');
  const [slips, setSlips] = useState(store.getSlips);
  const [cravings, setCravings] = useState(store.getCravings);
  const [dizzy, setDizzy] = useState(store.getDizzy);
  const [weights, setWeights] = useState(store.getWeights);
  const [fuel, setFuelState] = useState(store.getFuel);
  const [kg, setKg] = useState('');
  const [waist, setWaist] = useState('');
  const [sos, setSos] = useState(false);
  const [dizzyOpen, setDizzyOpen] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const today = activeDay(now);
  const wakeLog = store.getWakeLog();
  const garden = store.getGarden();
  const sm = smoking(settings, slips, now);
  const fs = fasting(settings, now, garden, (day) => wakeOn(day, wakeLog));
  const ws = weightSummary(weights, settings);
  const f = fuel[today] ?? { water: 0, mineral: 0, salt: 0 };
  const cravingsToday = cravings.filter((t) => dayOf(new Date(t)) === today).length;
  const nextSunday = (() => {
    const d = new Date(now);
    d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
    return dayOf(d);
  })();
  const sundayRule = longFast(settings, nextSunday, garden);

  const orange = hue(c, 'orange');
  const green = hue(c, 'green');
  const blue = hue(c, 'blue');
  const red = hue(c, 'red');
  const teal = hue(c, 'teal');
  const violet = hue(c, 'violet');

  const saveSettings = () => {
    store.setHealthText(settingsText);
    setSettings(currentHealth());
    heroChanged();
    const bad = parseHealth(settingsText).bad;
    setNote(bad.length ? s.hBad(bad.join(' · ')) : s.hSettingsSaved);
  };

  const slip = () => Alert.alert(s.hSlip, s.hSlipSure, [
    { text: s.cancel, style: 'cancel' },
    { text: s.hSlip, style: 'destructive', onPress: () => { store.addSlip(Date.now()); setSlips(store.getSlips()); heroChanged(); setNote(s.hSlipNote); } },
  ]);

  const bump = (key: 'water' | 'mineral' | 'salt', max: number) => {
    const next = { ...f, [key]: (f[key] + 1) % (max + 1) };
    store.setFuel(today, next);
    setFuelState(store.getFuel());
  };

  const addWeight = () => {
    const k = Number(kg.replace(',', '.'));
    const w = Number(waist.replace(',', '.'));
    if (!(k >= 30 && k <= 300)) return;
    store.addWeight({ day: today, kg: Math.round(k * 10) / 10, ...(w >= 40 && w <= 250 ? { waist: Math.round(w) } : {}) });
    setWeights(store.getWeights());
    setKg('');
    setWaist('');
  };

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Text style={[T.h1, { color: c.text }]}>{s.tabHealth}</Text>

      {/* ---- smoking ---- */}
      <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line, borderTopColor: orange.fill }]}>
        <Text style={[T.tiny, { color: orange.fill }]}>🚭 {s.hSmoke.toLocaleUpperCase('tr')}</Text>
        {sm.state === 'unset' ? <Text style={[T.small, { color: c.muted }]}>{s.hSmokeUnset}</Text> : null}
        {sm.state === 'before' ? (
          <>
            <Text style={[styles.big, { color: c.text }]}>{s.hBefore(sm.days)}</Text>
            <Text style={[T.small, { color: c.muted }]}>{s.hBeforeHelp}</Text>
          </>
        ) : null}
        {sm.state === 'free' ? (
          <>
            <Text style={[T.small, { color: c.muted }]}>{s.hFree}</Text>
            <Text style={[styles.big, { color: green.fill }]}>{span(sm.freeMs, s.hUnits)}</Text>
            {sm.slips ? <Text style={[T.small, { color: c.muted }]}>{s.hTotal(span(sm.totalMs, s.hUnits))} · {s.hSlips(sm.slips)}</Text> : null}
            <View style={styles.row}>
              <Pill c={c} color="blue" text={s.hNotSmoked(sm.notSmoked)} />
              {sm.saved ? <Pill c={c} color="amber" text={s.hSaved(Math.round(sm.saved).toLocaleString('tr-TR'))} /> : null}
            </View>
            <View style={{ gap: 4, marginTop: 4 }}>
              {sm.reached.slice(-3).map((m) => (
                <Text key={m.key} style={[T.small, { color: c.text }]}><Text style={{ color: green.fill }}>✓ </Text>{s.hMilestones[m.key]}</Text>
              ))}
              <Text style={[T.small, { color: c.muted }]}>
                {sm.next ? `→ ${s.hNext(span(sm.next.after - sm.freeMs, s.hUnits), s.hMilestones[sm.next.key])}` : s.hAllReached}
              </Text>
            </View>
          </>
        ) : null}
        <View style={styles.row}>
          <Pressable onPress={() => setSos(true)} style={({ pressed }) => [styles.bigBtn, { backgroundColor: orange.fill, opacity: pressed ? 0.75 : 1 }]}>
            <Text style={{ color: orange.on, fontFamily: sansBold, fontSize: 16 }}>🆘 {s.hCraving}</Text>
          </Pressable>
          {sm.state === 'free' ? <Btn c={c} label={s.hSlip} onPress={slip} /> : null}
        </View>
        {cravingsToday ? <Text style={[T.small, { color: orange.fill }]}>🔥 {s.hCravingsToday(cravingsToday)}</Text> : null}
      </View>

      {/* ---- fasting ---- */}
      <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line, borderTopColor: fs.state === 'eating' ? green.fill : fs.long ? violet.fill : teal.fill }]}>
        <Text style={[T.tiny, { color: fs.state === 'eating' ? green.fill : fs.long ? violet.fill : teal.fill }]}>
          ⏳ {s.hFast.toLocaleUpperCase('tr')}{fs.long ? ` · ${s.hLong.toLocaleUpperCase('tr')}` : ''}
        </Text>
        {fs.state === 'eating' ? (
          <>
            <Text style={[styles.big, { color: green.fill }]}>{s.hEating}</Text>
            <Text style={[T.small, { color: c.muted }]}>{s.hEatUntil(hhmm(fs.until))}</Text>
          </>
        ) : (
          <>
            <Text style={[T.small, { color: c.muted }]}>{s.hFasting}</Text>
            <Text style={[styles.big, { color: c.text }]}>{s.hOf(span(now - fs.since, s.hUnits), `${Math.round(fs.planned)} ${s.hUnits.h}`)}</Text>
            <View style={[styles.track, { backgroundColor: c.code }]}>
              <View style={{ width: `${Math.min(100, Math.round((fs.hours / Math.max(1, fs.planned)) * 100))}%`, height: '100%', backgroundColor: fs.long ? violet.fill : teal.fill }} />
            </View>
            {fs.next ? <Text style={[T.small, { color: c.text }]}>{fs.next.kind === 'break' ? s.hBreakAt(hhmm(fs.next.start)) : s.hUntil(hhmm(fs.next.start))}</Text> : null}
          </>
        )}
        {sundayRule === 'garden' || sundayRule === 'quit-week' ? <Text style={[T.small, { color: c.muted }]}>{s.hSundayNo[sundayRule]}</Text> : null}
        <Pressable onPress={() => setDizzyOpen(true)} style={({ pressed }) => [styles.bigBtn, { backgroundColor: red.fill, opacity: pressed ? 0.75 : 1, alignSelf: 'flex-start' }]}>
          <Text style={{ color: red.on, fontFamily: sansBold, fontSize: 16 }}>😵 {s.hDizzy}</Text>
        </Pressable>
        {dizzy.length ? <Text style={[T.tiny, { color: c.faint, letterSpacing: 0 }]}>{s.hDizzyCount(dizzy.length)}</Text> : null}
        <Text style={[T.tiny, { color: c.muted, marginTop: 6 }]}>{s.hFuel.toLocaleUpperCase('tr')}</Text>
        <View style={styles.row}>
          <Counter c={c} color="blue" label={`💧 ${s.hWater}`} value={`${f.water}/10`} on={f.water > 0} onPress={() => bump('water', 10)} />
          <Counter c={c} color="teal" label={`🫧 ${s.hMineral}`} value={`${f.mineral}/2`} on={f.mineral > 0} onPress={() => bump('mineral', 2)} />
          <Counter c={c} color="slate" label={`🧂 ${s.hSalt}`} value={f.salt ? '✓' : '–'} on={f.salt > 0} onPress={() => bump('salt', 1)} />
        </View>
      </View>

      {/* ---- weight ---- */}
      <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line, borderTopColor: blue.fill }]}>
        <Text style={[T.tiny, { color: blue.fill }]}>⚖️ {s.hWeight.toLocaleUpperCase('tr')}</Text>
        {!ws ? <Text style={[T.small, { color: c.muted }]}>{s.hWeightNone}</Text> : (
          <>
            <Text style={[styles.big, { color: c.text }]}>{ws.last.kg} kg{ws.last.waist ? ` · ${ws.last.waist} cm` : ''}</Text>
            <View style={styles.row}>
              {ws.lost > 0 ? <Pill c={c} color="green" text={s.hLost(ws.lost.toFixed(1))} /> : null}
              {settings.target && ws.toGo > 0 ? <Pill c={c} color="blue" text={s.hToGo(ws.toGo.toFixed(1))} /> : null}
              {ws.bmi ? <Pill c={c} color="slate" text={s.hBmi(ws.bmi.toFixed(1))} /> : null}
            </View>
            {settings.target ? (
              <View style={[styles.track, { backgroundColor: c.code }]}>
                <View style={{ width: `${Math.round(ws.progress * 100)}%`, height: '100%', backgroundColor: green.fill }} />
              </View>
            ) : null}
            <Bars c={c} values={ws.entries.slice(-10).map((e) => e.kg)} color={blue.fill} />
          </>
        )}
        <View style={styles.row}>
          <TextInput value={kg} onChangeText={setKg} placeholder={s.hWeightKg} placeholderTextColor={c.faint} keyboardType="decimal-pad"
            style={[styles.input, { color: c.text, borderColor: c.line, backgroundColor: c.code }]} />
          <TextInput value={waist} onChangeText={setWaist} placeholder={s.hWaist} placeholderTextColor={c.faint} keyboardType="decimal-pad"
            style={[styles.input, { color: c.text, borderColor: c.line, backgroundColor: c.code }]} />
          <Btn c={c} primary label={s.hWeightAdd} onPress={addWeight} />
        </View>
      </View>

      {/* ---- settings ---- */}
      <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line, borderTopColor: c.line }]}>
        <Text style={[T.tiny, { color: c.muted }]}>{s.hSettings.toLocaleUpperCase('tr')}</Text>
        <Text style={[T.small, { color: c.muted }]}>{s.hSettingsHelp}</Text>
        <TextInput value={settingsText} onChangeText={setSettingsText} multiline autoCapitalize="none" autoCorrect={false}
          style={[styles.input, { color: c.text, borderColor: c.line, backgroundColor: c.code, minHeight: 64, flex: 0 }]} />
        <Btn c={c} label={s.hSave} onPress={saveSettings} />
        {note ? <Text style={[T.small, { color: c.muted }]}>{note}</Text> : null}
      </View>
      <Text style={[T.tiny, { color: c.faint, letterSpacing: 0 }]}>{s.hNote}</Text>

      <BreathModal s={s} c={c} open={sos} onClose={(beat) => {
        setSos(false);
        if (beat) {
          store.addCraving(Date.now());
          setCravings(store.getCravings());
          heroChanged();
          setNote(s.hBeatSaved);
        }
      }} />
      <Modal visible={dizzyOpen} transparent animationType="fade" onRequestClose={() => setDizzyOpen(false)}>
        <View style={styles.shade}>
          <View style={[styles.modal, { backgroundColor: c.panel, borderColor: red.fill }]}>
            <Text style={[T.h1, { color: red.fill }]}>{s.hDizzyTitle}</Text>
            <Text style={[T.body, { color: c.text }]}>{s.hDizzyBody}</Text>
            <Pressable onPress={() => { store.addDizzy(Date.now()); setDizzy(store.getDizzy()); setDizzyOpen(false); }}
              style={[styles.bigBtn, { backgroundColor: red.fill, alignSelf: 'stretch', alignItems: 'center' }]}>
              <Text style={{ color: red.on, fontFamily: sansBold, fontSize: 16 }}>{s.hDizzyOk}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function Pill({ c, color, text }: { c: Colors; color: string; text: string }) {
  const h = hue(c, color);
  return (
    <View style={{ backgroundColor: h.fill, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ color: h.on, fontSize: 13, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}

export function Counter({ c, color, label, value, on, onPress }: { c: Colors; color: string; label: string; value: string; on: boolean; onPress: () => void }) {
  const h = hue(c, color);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flex: 1, borderRadius: 12, padding: 10, borderWidth: 2, borderColor: h.fill,
      backgroundColor: on ? h.fill : 'transparent', opacity: pressed ? 0.7 : 1, gap: 2 }]}>
      <Text style={{ color: on ? h.on : c.text, fontSize: 12, fontWeight: '600' }} numberOfLines={1}>{label}</Text>
      <Text style={{ color: on ? h.on : c.muted, fontFamily: mono, fontSize: 15 }}>{value}</Text>
    </Pressable>
  );
}

function Bars({ c, values, color }: { c: Colors; values: number[]; color: string }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values) - 1;
  const hi = Math.max(...values) + 1;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 60, marginTop: 4 }}>
      {values.map((v, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
          <View style={{ width: '70%', height: 6 + ((v - lo) / (hi - lo)) * 44, backgroundColor: color, borderRadius: 3, opacity: i === values.length - 1 ? 1 : 0.55 }} />
          <Text style={{ fontSize: 9, color: c.faint, fontFamily: mono }}>{Math.round(v)}</Text>
        </View>
      ))}
    </View>
  );
}

// Four minutes of 4-4-6 breathing with a circle that grows and shrinks, and a few things to do instead.
const PHASES: { key: 'hIn' | 'hHold' | 'hOut'; secs: number; to: number }[] = [
  { key: 'hIn', secs: 4, to: 1 }, { key: 'hHold', secs: 4, to: 1 }, { key: 'hOut', secs: 6, to: 0 },
];
const SOS_SECS = 240;

function BreathModal({ s, c, open, onClose }: { s: Strings; c: Colors; open: boolean; onClose: (beat: boolean) => void }) {
  const [left, setLeft] = useState(SOS_SECS);
  const [phase, setPhase] = useState(0);
  const [size] = useState(() => new Animated.Value(0));
  const started = useRef(0);
  useEffect(() => {
    if (!open) return;
    started.current = Date.now();
    let i = 0;
    let stop = false;
    const step = () => {
      if (stop) return;
      const p = PHASES[i % PHASES.length];
      setPhase(i % PHASES.length);
      Animated.timing(size, { toValue: p.to, duration: p.secs * 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }).start(() => {
        i += 1;
        step();
      });
    };
    step();
    const t = setInterval(() => setLeft(Math.max(0, SOS_SECS - Math.floor((Date.now() - started.current) / 1000))), 500);
    return () => {
      stop = true;
      clearInterval(t);
      size.stopAnimation();
      size.setValue(0);
      setLeft(SOS_SECS);
    };
  }, [open, size]);
  const o = hue(c, 'orange');
  const scale = size.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] });
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => onClose(false)}>
      <View style={styles.shade}>
        <View style={[styles.modal, { backgroundColor: c.panel, borderColor: o.fill, alignItems: 'center' }]}>
          <Text style={[T.h1, { color: c.text }]}>{s.hBreathTitle}</Text>
          <Text style={[T.small, { color: c.muted, textAlign: 'center' }]}>{s.hBreathHelp}</Text>
          <View style={{ width: 200, height: 200, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={{ position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: o.fill, opacity: 0.85, transform: [{ scale }] }} />
            <Text style={{ color: o.on, fontFamily: sansBold, fontSize: 20 }}>{s[PHASES[phase].key]}</Text>
          </View>
          <Text style={{ fontFamily: mono, fontSize: 28, color: c.text }}>{`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}</Text>
          <View style={{ gap: 2, alignSelf: 'stretch' }}>
            {s.hTips.map((t) => <Text key={t} style={[T.small, { color: c.text }]}>• {t}</Text>)}
          </View>
          <View style={[styles.row, { alignSelf: 'stretch', justifyContent: 'space-between' }]}>
            <Btn c={c} label={s.cancel} onPress={() => onClose(false)} />
            <Pressable onPress={() => onClose(true)} style={[styles.bigBtn, { backgroundColor: hue(c, 'green').fill }]}>
              <Text style={{ color: hue(c, 'green').on, fontFamily: sansBold, fontSize: 16 }}>✓ {s.hBeat}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 40, gap: 14 },
  card: { borderWidth: 1, borderTopWidth: 4, borderRadius: 14, padding: 16, gap: 8 },
  big: { fontSize: 26, lineHeight: 32, fontFamily: sansBold },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  bigBtn: { borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12 },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  input: { flex: 1, minWidth: 70, borderWidth: 1, borderRadius: 12, padding: 10, fontFamily: mono, fontSize: 14 },
  shade: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  modal: { borderWidth: 2, borderRadius: 20, padding: 20, gap: 12 },
});
