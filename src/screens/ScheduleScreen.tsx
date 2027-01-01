import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import type { Strings } from '../lib/i18n';
import { EXAMPLE_EN, EXAMPLE_TR, EXAMPLE_WAKE_EN, EXAMPLE_WAKE_TR, itemsFor, parseSchedule, SHORT_DAYS, timeText, weekday } from '../lib/schedule';
import * as store from '../lib/store';
import { reapplyAll } from '../day';
import { usesWake } from '../lib/wake';
import { mono, type as T, type Colors } from '../theme';
import { Btn } from './TaskCard';

export function ScheduleScreen({ s, c, prefs }: { s: Strings; c: Colors; prefs: store.Prefs }) {
  const [text, setText] = useState(() => store.getScheduleText());
  const [day, setDay] = useState(() => weekday(new Date()));
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const parsed = useMemo(() => parseSchedule(text), [text]);
  const preview = itemsFor(parsed.items, day);
  const names = SHORT_DAYS[s.lang];

  const importFile = async () => {
    setMsg('');
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: ['text/*', 'application/json'], copyToCacheDirectory: true });
      if (r.canceled || !r.assets?.length) return;
      const content = await new File(r.assets[0].uri).text();
      setText(content.slice(0, 20000));
    } catch {
      setMsg(s.importFailed);
    }
  };

  const save = async () => {
    setBusy(true);
    setMsg('');
    try {
      store.setScheduleText(text);
      const n = await reapplyAll();
      if (usesWake(parsed.items)) setMsg(s.savedWake(parsed.items.length, n));
      else setMsg(n || !parsed.items.length || !prefs.scheduleOn ? s.saved(parsed.items.length, n) : s.savedNoNotif(parsed.items.length));
    } catch (e) {
      setMsg(`${s.error}: ${e instanceof Error ? e.message : ''}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Text style={[T.h1, { color: c.text }]}>{s.scheduleTitle}</Text>
      <Text style={[T.small, { color: c.muted }]}>{s.scheduleHelp}</Text>
      {prefs.fromComputer && store.getPairing() ? <Text style={[T.small, { color: c.accent }]}>{s.fromComputerNote}</Text> : null}
      <View style={styles.row}>
        <Btn label={s.example} c={c} onPress={() => setText(s.lang === 'tr' ? EXAMPLE_TR : EXAMPLE_EN)} />
        <Btn label={s.exampleWake} c={c} onPress={() => setText(s.lang === 'tr' ? EXAMPLE_WAKE_TR : EXAMPLE_WAKE_EN)} />
        <Btn label={s.importFile} c={c} onPress={importFile} />
      </View>
      <TextInput
        value={text}
        onChangeText={setText}
        multiline
        autoCapitalize="none"
        autoCorrect={false}
        textAlignVertical="top"
        placeholder={s.lang === 'tr' ? '07:00 Kalk\n09:00-12:00 Çalış' : '07:00 Get up\n09:00-12:00 Work'}
        placeholderTextColor={c.faint}
        style={[styles.editor, { color: c.text, backgroundColor: c.code, borderColor: c.line }]}
      />
      {parsed.errors.length ? (
        <View style={[styles.box, { borderColor: c.line, backgroundColor: c.panel }]}>
          <Text style={[T.small, { color: c.warn }]}>{s.unclear}</Text>
          {parsed.errors.slice(0, 8).map((e) => (
            <Text key={e.line} style={[T.small, { color: c.muted, fontFamily: mono }]}>
              {e.line}: {e.text}
            </Text>
          ))}
        </View>
      ) : null}
      <Btn label={busy ? '…' : s.save} c={c} primary disabled={busy} onPress={save} />
      {msg ? <Text style={[T.small, { color: c.good }]}>{msg}</Text> : null}

      <Text style={[T.h2, { color: c.text, marginTop: 8 }]}>{s.preview}</Text>
      <View style={styles.days}>
        {names.map((n, i) => (
          <Pressable
            key={n}
            onPress={() => setDay(i)}
            accessibilityRole="button"
            accessibilityState={{ selected: day === i }}
            style={[styles.chip, { borderColor: day === i ? c.accent : c.line, backgroundColor: day === i ? c.accent : c.panel }]}>
            <Text style={{ color: day === i ? c.accentText : c.text, fontSize: 14, fontWeight: '600' }}>{n}</Text>
          </Pressable>
        ))}
      </View>
      <View style={[styles.box, { borderColor: c.line, backgroundColor: c.panel }]}>
        {preview.length ? (
          preview.map((it) => (
            <View key={it.id} style={styles.previewRow}>
              <Text style={[T.small, { color: c.muted, width: 92, fontVariant: ['tabular-nums'] }]}>
                {timeText(it)}
              </Text>
              <Text style={[T.body, { color: c.text, flex: 1 }]}>{it.text}</Text>
            </View>
          ))
        ) : (
          <Text style={[T.small, { color: c.muted }]}>—</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 40, gap: 12 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  editor: { minHeight: 300, borderWidth: 1, borderRadius: 14, padding: 12, fontFamily: mono, fontSize: 14, lineHeight: 21 },
  box: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 6 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, minWidth: 44, alignItems: 'center' },
  previewRow: { flexDirection: 'row', gap: 8, alignItems: 'baseline' },
});
