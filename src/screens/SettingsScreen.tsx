import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { IrisClient, IrisError } from '../lib/iris';
import type { Language, Strings } from '../lib/i18n';
import { describe, PairingError, parsePairing } from '../lib/pairing';
import * as store from '../lib/store';
import { askPermission, hasPermission } from '../notifications';
import { syncNow } from '../sync';
import { mono, type as T, type Colors } from '../theme';
import { Btn } from './TaskCard';

type Props = { s: Strings; c: Colors; prefs: store.Prefs; onPrefs: (p: store.Prefs) => void; onPaired: () => void };

const LEADS = [0, 5, 10, 15];
const LANGUAGES: Language[] = ['system', 'tr', 'en'];
const THEMES: store.Prefs['theme'][] = ['system', 'dark', 'light'];

function Toggle({ c, label, value, onChange }: { c: Colors; label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.toggle}>
      <Text style={[T.body, { color: c.text, flex: 1 }]}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: c.accent, false: c.line }} thumbColor={c.raised} />
    </View>
  );
}

function Chips<V extends string | number>({ c, options, value, label, onPick }: { c: Colors; options: V[]; value: V; label: (v: V) => string; onPick: (v: V) => void }) {
  return (
    <View style={styles.chips}>
      {options.map((o) => (
        <Pressable
          key={String(o)}
          onPress={() => onPick(o)}
          accessibilityRole="button"
          accessibilityState={{ selected: o === value }}
          style={[styles.chip, { borderColor: o === value ? c.accent : c.line, backgroundColor: o === value ? c.accent : c.panel }]}>
          <Text style={{ color: o === value ? c.accentText : c.text, fontSize: 14, fontWeight: '600' }}>{label(o)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function SettingsScreen({ s, c, prefs, onPrefs, onPaired }: Props) {
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [allowed, setAllowed] = useState(true);
  const [pairing, setPairingState] = useState(() => store.getPairing());
  const status = store.getStatus();

  useEffect(() => {
    hasPermission().then(setAllowed).catch(() => setAllowed(false));
  }, []);

  const pair = async () => {
    setMsg('');
    let p;
    try {
      p = parsePairing(code);
    } catch (e) {
      const kind = e instanceof PairingError ? e.message : '';
      setMsg(kind === 'missing-token' ? s.errMissingToken : kind === 'bad-token' ? s.errBadToken : s.errBadAddress);
      return;
    }
    setBusy(true);
    try {
      await new IrisClient(p).status(); // proves address and token before keeping them
      store.setPairing(p);
      setPairingState(p);
      setCode('');
      if (!(await hasPermission())) setAllowed(await askPermission());
      await syncNow();
      onPaired();
    } catch (e) {
      setMsg(e instanceof IrisError && e.status === 401 ? s.unauthorized : s.errUnreachable);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Text style={[T.h1, { color: c.text }]}>{s.tabSettings}</Text>

      <View style={[styles.box, { backgroundColor: c.panel, borderColor: c.line }]}>
        <Text style={[T.h2, { color: c.text }]}>{s.notifications}</Text>
        {!allowed ? (
          <>
            <Text style={[T.small, { color: c.warn }]}>{s.notifOff}</Text>
            <Btn label={s.allowNotif} c={c} primary onPress={async () => setAllowed(await askPermission())} />
          </>
        ) : null}
        <Toggle c={c} label={s.clock} value={prefs.clock} onChange={(v) => onPrefs({ ...prefs, clock: v })} />
        <Text style={[T.small, { color: c.muted }]}>{s.clockHelp}</Text>
        {prefs.clock ? (
          <>
            <Toggle c={c} label={s.remindersOn} value={prefs.scheduleOn} onChange={(v) => onPrefs({ ...prefs, scheduleOn: v })} />
            <Toggle c={c} label={s.hourly} value={prefs.hourly} onChange={(v) => onPrefs({ ...prefs, hourly: v })} />
            <Text style={[T.small, { color: c.muted }]}>{s.lead}</Text>
            <Chips c={c} options={LEADS} value={prefs.lead} label={s.leadOpt} onPick={(v) => onPrefs({ ...prefs, lead: v })} />
          </>
        ) : null}
      </View>

      <View style={[styles.box, { backgroundColor: c.panel, borderColor: c.line }]}>
        <Text style={[T.h2, { color: c.text }]}>{s.language}</Text>
        <Chips c={c} options={LANGUAGES} value={prefs.lang} label={(v) => s.languageOpt[v]} onPick={(v) => onPrefs({ ...prefs, lang: v })} />
        <Text style={[T.h2, { color: c.text }]}>{s.theme}</Text>
        <Chips
          c={c}
          options={THEMES}
          value={prefs.theme}
          label={(v) => s.themeOpt[v]}
          onPick={(v) => onPrefs({ ...prefs, theme: v })}
        />
      </View>

      <View style={[styles.box, { backgroundColor: c.panel, borderColor: c.line }]}>
        <Text style={[T.h2, { color: c.text }]}>{s.pairTitle}</Text>
        {pairing ? <Text style={[T.body, { color: c.good }]}>{s.pairedWith(describe(pairing))}</Text> : null}
        <Text style={[T.small, { color: c.muted }]}>{s.pairHelp}</Text>
        <TextInput
          value={code}
          onChangeText={setCode}
          placeholder={s.pairPlaceholder}
          placeholderTextColor={c.faint}
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.input, { color: c.text, borderColor: c.line, backgroundColor: c.code }]}
        />
        <View style={styles.chips}>
          <Btn label={busy ? s.pairing : s.pairButton} c={c} primary disabled={busy || !code.trim()} onPress={pair} />
          {pairing ? (
            <Btn
              label={s.unpair}
              c={c}
              onPress={() => {
                store.clearAll();
                setPairingState(null);
                onPaired();
              }}
            />
          ) : null}
        </View>
        {msg ? <Text style={[T.small, { color: c.bad }]}>{msg}</Text> : null}
        {pairing ? (
          <>
            <Toggle
              c={c}
              label={s.fromComputer}
              value={prefs.fromComputer}
              onChange={(v) => {
                if (v) store.setPulled(0); // take the file at the next sync even if it is old
                onPrefs({ ...prefs, fromComputer: v });
                if (v) syncNow().catch(() => {});
              }}
            />
            <Text style={[T.small, { color: c.muted }]}>{s.fromComputerHelp}</Text>
          </>
        ) : null}
        {status?.plan_at && pairing ? <Text style={[T.small, { color: c.muted }]}>{s.planAt(status.plan_at)}</Text> : null}
        {pairing ? <Text style={[T.small, { color: c.muted }]}>{s.background}</Text> : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 14, paddingBottom: 40 },
  box: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 10 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  input: { borderWidth: 1, borderRadius: 14, padding: 12, fontSize: 14, fontFamily: mono },
});
