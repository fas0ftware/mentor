import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { IrisClient, IrisError } from '../lib/iris';
import type { Strings } from '../lib/i18n';
import { describe, PairingError, parsePairing } from '../lib/pairing';
import * as store from '../lib/store';
import { askPermission, hasPermission } from '../notifications';
import { syncNow } from '../sync';
import type { Colors } from '../theme';
import { Btn } from './TaskCard';

type Props = { s: Strings; c: Colors; onPaired: () => void; onBack?: () => void };

export function SettingsScreen({ s, c, onPaired, onBack }: Props) {
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [allowed, setAllowed] = useState(true);
  const pairing = store.getPairing();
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
      {onBack ? <Btn label={`‹ ${s.back}`} c={c} onPress={onBack} /> : null}
      <Text style={[styles.h1, { color: c.text }]}>{pairing ? s.settings : 'Mentor'}</Text>
      {!pairing ? <Text style={[styles.p, { color: c.muted }]}>{s.appTagline}</Text> : null}

      <View style={[styles.box, { backgroundColor: c.panel, borderColor: c.line }]}>
        <Text style={[styles.h2, { color: c.text }]}>{s.pairTitle}</Text>
        {pairing ? <Text style={[styles.p, { color: c.text }]}>{s.pairedWith(describe(pairing))}</Text> : null}
        <Text style={[styles.p, { color: c.muted }]}>{s.pairHelp}</Text>
        <TextInput
          value={code}
          onChangeText={setCode}
          placeholder={s.pairPlaceholder}
          placeholderTextColor={c.muted}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={false}
          style={[styles.input, { color: c.text, borderColor: c.line, backgroundColor: c.bg }]}
        />
        <View style={styles.row}>
          <Btn label={busy ? s.pairing : s.pairButton} c={c} primary disabled={busy || !code.trim()} onPress={pair} />
          {pairing ? (
            <Btn
              label={s.unpair}
              c={c}
              onPress={() => {
                store.clearAll();
                onPaired();
              }}
            />
          ) : null}
        </View>
        {msg ? <Text style={[styles.p, { color: c.bad }]}>{msg}</Text> : null}
      </View>

      <View style={[styles.box, { backgroundColor: c.panel, borderColor: c.line }]}>
        <Text style={[styles.h2, { color: c.text }]}>{s.notifications}</Text>
        {!allowed ? (
          <>
            <Text style={[styles.p, { color: c.warn }]}>{s.notifOff}</Text>
            <Btn label={s.allowNotif} c={c} onPress={async () => setAllowed(await askPermission())} />
          </>
        ) : null}
        {status?.plan_at ? <Text style={[styles.p, { color: c.text }]}>{s.planAt(status.plan_at)}</Text> : null}
        <Text style={[styles.p, { color: c.muted }]}>{s.background}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, paddingBottom: 48 },
  h1: { fontSize: 26, fontWeight: '700' },
  h2: { fontSize: 17, fontWeight: '600' },
  p: { fontSize: 15, lineHeight: 21 },
  box: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  input: { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 14, fontFamily: 'monospace' },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
