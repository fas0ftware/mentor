import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import type { Task } from '../lib/iris';
import type { Strings } from '../lib/i18n';
import { mono, type Colors } from '../theme';

type Props = {
  task: Task;
  s: Strings;
  c: Colors;
  busy: boolean;
  onAct: (what: 'done' | 'snooze' | 'reopen', hours?: number) => void;
};

const fmt = (sec: number) => new Date(sec * 1000).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' });

export function TaskCard({ task: t, s, c, busy, onAct }: Props) {
  const [copied, setCopied] = useState(false);
  const [why, setWhy] = useState(false);
  const state =
    t.state === 'snoozed' ? s.snoozedUntil(fmt(t.snooze_until)) : t.state === 'done' ? s.doneLabel : t.state === 'gone' ? s.goneLabel : '';
  return (
    <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line, borderLeftColor: c.prio[t.priority] }, t.state !== 'open' && styles.faded]}>
      <View style={styles.head}>
        <Text style={[styles.prio, { color: c.prio[t.priority] }]}>{t.priority.toUpperCase()}</Text>
        <Text style={[styles.source, { color: c.muted }]}>{t.source}</Text>
        {t.reopened > 0 && t.state === 'open' ? <Text style={[styles.source, { color: c.warn }]}>{s.stillThere}</Text> : null}
      </View>
      <Text style={[styles.title, { color: c.text }, t.state === 'gone' && styles.struck]}>{t.title}</Text>
      {t.action ? <Text style={[styles.body, { color: c.text }]}>{t.action}</Text> : null}
      {t.command ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={s.copy}
          onPress={async () => {
            await Clipboard.setStringAsync(t.command);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          style={[styles.cmd, { backgroundColor: c.code, borderColor: c.line }]}>
          <Text style={[styles.cmdText, { color: c.text }]} selectable>{t.command}</Text>
          <Text style={[styles.copy, { color: c.accent }]}>{copied ? s.copied : s.copy}</Text>
        </Pressable>
      ) : null}
      {t.why ? (
        <Pressable onPress={() => setWhy(!why)}>
          <Text style={[styles.link, { color: c.muted }]}>{why ? '▾ ' : '▸ '}{s.why}</Text>
          {why ? <Text style={[styles.body, { color: c.muted }]}>{t.why}</Text> : null}
        </Pressable>
      ) : null}
      <View style={styles.actions}>
        {t.state === 'open' ? (
          <>
            <Btn label={s.done} c={c} primary disabled={busy} onPress={() => onAct('done')} />
            <Btn label={s.snoozeDay} c={c} disabled={busy} onPress={() => onAct('snooze', 24)} />
            <Btn label={s.snoozeWeek} c={c} disabled={busy} onPress={() => onAct('snooze', 168)} />
          </>
        ) : null}
        {t.state === 'snoozed' || t.state === 'done' ? <Btn label="↺" c={c} disabled={busy} onPress={() => onAct('reopen')} /> : null}
        {state ? <Text style={[styles.meta, { color: c.muted }]}>{state}</Text> : null}
        {t.link && /^https?:\/\//.test(t.link) ? (
          <Text style={[styles.link, { color: c.accent }]} onPress={() => Linking.openURL(t.link)}>{s.open}</Text>
        ) : null}
      </View>
    </View>
  );
}

export function Btn({ label, onPress, c, primary, disabled }: { label: string; onPress: () => void; c: Colors; primary?: boolean; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        { borderColor: primary ? c.accent : c.line, backgroundColor: primary ? c.accent : c.panel },
        (pressed || disabled) && { opacity: 0.6 },
      ]}>
      <Text style={{ color: primary ? c.accentText : c.text, fontSize: 14, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderLeftWidth: 4, borderRadius: 14, padding: 14, marginBottom: 10, gap: 6 },
  faded: { opacity: 0.65 },
  head: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  prio: { fontSize: 11, fontWeight: '700' },
  source: { fontSize: 12, fontFamily: mono },
  title: { fontSize: 17, fontWeight: '600' },
  struck: { textDecorationLine: 'line-through' },
  body: { fontSize: 15, lineHeight: 21 },
  cmd: { borderWidth: 1, borderRadius: 10, padding: 8, flexDirection: 'row', gap: 8, alignItems: 'center' },
  cmdText: { flex: 1, fontFamily: mono, fontSize: 13 },
  copy: { fontSize: 13, fontWeight: '600' },
  link: { fontSize: 14, paddingVertical: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 4 },
  btn: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, minHeight: 40, justifyContent: 'center' },
  meta: { fontSize: 13 },
});
