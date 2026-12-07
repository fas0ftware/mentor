// The Hero tab (0.7): the avatar, level and XP, the streak with garden days, a D&D-style character
// sheet and the level test's starting values.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { heroChanged, useHero } from '../heroState';
import { STAGES, titleIndex, parseBase } from '../lib/hero';
import type { Strings } from '../lib/i18n';
import { dayKey } from '../lib/schedule';
import * as store from '../lib/store';
import { mono, type as T, type Colors } from '../theme';
import { Avatar } from './Avatar';
import { Btn } from './TaskCard';

// D&D modifier: 10 is average, every 2 points is ±1.
const mod = (v: number) => {
  const m = Math.floor((v - 10) / 2);
  return m >= 0 ? `+${m}` : `${m}`;
};

export function HeroScreen({ s, c }: { s: Strings; c: Colors }) {
  const h = useHero();
  const today = dayKey(new Date());
  const [garden, setGarden] = useState(store.getGarden);
  const [baseText, setBaseText] = useState(store.getHeroBase);
  const [note, setNote] = useState('');
  const gardenToday = garden.includes(today);
  const [stageName, stageText] = s.heroStages[h.stage.stage.key];
  const title = s.heroTitles[titleIndex(h.level)];
  const upper = (t: string) => t.toLocaleUpperCase(s.lang === 'tr' ? 'tr' : undefined);

  const saveBase = () => {
    const { base, bad } = parseBase(baseText);
    store.setHeroBase(baseText);
    setNote(bad.length ? s.heroTestBad(bad.join(', ')) : s.heroTestSaved(Object.keys(base).length));
    heroChanged();
  };

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page}>
      {/* the avatar and the level */}
      <View style={[styles.card, styles.heroCard, { backgroundColor: c.panel, borderColor: c.line }]}>
        <View style={[styles.stageGlow, { backgroundColor: c.raised, borderColor: c.line }]}>
          <Avatar stage={h.stage.index} size={150} accent={c.accent} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[T.tiny, { color: c.accent }]}>{upper(s.heroLevel(h.level))}</Text>
          <Text style={[T.h1, { color: c.text, letterSpacing: 1 }]}>{stageName}</Text>
          <Text style={[T.small, { color: c.muted }]}>{title}</Text>
          <View style={[styles.xpTrack, { backgroundColor: c.code, borderColor: c.line }]}>
            <View style={[styles.xpFill, { width: `${Math.round((100 * h.into) / h.need)}%`, backgroundColor: c.accent }]} />
          </View>
          <Text style={[T.tiny, { color: c.muted }]}>{s.heroXp(h.into, h.need)} · {s.heroTotalXp(h.xp)}</Text>
          <View style={styles.streakRow}>
            <Text style={[styles.flame, { color: h.streak ? c.now : c.faint }]}>🔥</Text>
            <Text style={[T.body, { color: c.text, fontWeight: '700' }]}>{s.heroStreak(h.streak)}</Text>
            <Text style={[T.small, { color: c.muted }]}> · {s.heroBest(h.best)}</Text>
          </View>
        </View>
      </View>
      <Text style={[T.small, { color: c.muted, marginTop: -4 }]}>{stageText}</Text>
      <Text style={[T.small, { color: c.text }]}>
        {h.stage.next ? s.heroNextStage(h.stage.next.at - h.streak, s.heroStages[h.stage.next.key][0]) : s.heroMaxStage}
      </Text>

      {/* today and garden days */}
      <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line, gap: 10 }]}>
        <Text style={[T.body, { color: h.todayXp ? c.good : c.muted, fontWeight: '600' }]}>{s.heroToday(h.todayXp)}</Text>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: gardenToday }}
          onPress={() => {
            setGarden(store.toggleGarden(today));
            heroChanged();
          }}
          style={({ pressed }) => [
            styles.garden,
            { borderColor: gardenToday ? c.good : c.line, backgroundColor: gardenToday ? c.nowSoft : c.raised },
            pressed && { opacity: 0.7 },
          ]}>
          <Text style={{ fontSize: 20 }}>🌱</Text>
          <Text style={[T.small, { color: c.text, flex: 1, fontWeight: '600' }]}>{gardenToday ? s.heroGardenOn : s.heroGarden}</Text>
        </Pressable>
        <Text style={[T.tiny, { color: c.faint, letterSpacing: 0 }]}>{s.heroGardenHelp} {garden.length ? s.heroGardenDays(garden.length) : ''}</Text>
      </View>

      {/* the character sheet */}
      <Text style={[T.h2, { color: c.text, marginTop: 6 }]}>{upper(s.heroSheet)}</Text>
      <View style={styles.sheet}>
        {h.stats.map((st) => {
          const [abbr, source] = s.heroStatNames[st.key];
          return (
            <View key={st.key} style={[styles.stat, { backgroundColor: c.panel, borderColor: st.value ? c.accent : c.line }]}>
              <Text style={[T.tiny, { color: c.accent, fontWeight: '700' }]}>{abbr}</Text>
              <Text style={[styles.statValue, { color: c.text }]}>{st.value}</Text>
              <View style={[styles.mod, { borderColor: c.line, backgroundColor: c.code }]}>
                <Text style={[T.tiny, { color: c.muted }]}>{mod(st.value)}</Text>
              </View>
              <View style={[styles.statTrack, { backgroundColor: c.code }]}>
                <View style={[styles.statFill, { width: `${Math.round(st.progress * 100)}%`, backgroundColor: c.accent }]} />
              </View>
              <Text style={[styles.statSource, { color: c.muted }]} numberOfLines={2}>{source}</Text>
              <Text style={[styles.statSource, { color: c.faint }]}>{st.key === 'CON' ? s.heroConHelp(st.per) : s.heroStatHelp(st.per)}</Text>
            </View>
          );
        })}
      </View>
      {h.stats.every((st) => st.base === 0) ? <Text style={[T.small, { color: c.muted }]}>{s.heroBaseNote}</Text> : null}

      {/* the avatar's road */}
      <Text style={[T.h2, { color: c.text, marginTop: 6 }]}>{upper(s.heroRoad)}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {STAGES.map((st, n) => {
          const reached = n <= h.stage.index;
          return (
            <View key={st.key} style={[styles.road, { backgroundColor: c.panel, borderColor: n === h.stage.index ? c.accent : c.line, opacity: reached ? 1 : 0.55 }]}>
              <Avatar stage={n} size={64} accent={c.accent} />
              <Text style={[T.tiny, { color: reached ? c.text : c.muted, letterSpacing: 0, textAlign: 'center' }]} numberOfLines={2}>
                {s.heroStages[st.key][0]}
              </Text>
              <Text style={[T.tiny, { color: c.faint, letterSpacing: 0 }]}>{s.heroDays(st.at)}</Text>
            </View>
          );
        })}
      </ScrollView>

      {/* the level test */}
      <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line, gap: 8, marginTop: 6 }]}>
        <Text style={[T.h2, { color: c.text }]}>{upper(s.heroTest)}</Text>
        <Text style={[T.small, { color: c.muted }]}>{s.heroTestHelp}</Text>
        <TextInput
          value={baseText}
          onChangeText={setBaseText}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="STR 0, DEX 0, CON 0, INT 0, WIS 0, CHA 0"
          placeholderTextColor={c.faint}
          style={[styles.input, { color: c.text, borderColor: c.line, backgroundColor: c.code }]}
        />
        <Btn label={s.heroTestSave} c={c} onPress={saveBase} />
        {note ? <Text style={[T.small, { color: c.muted }]}>{note}</Text> : null}
      </View>
      <Text style={[T.tiny, { color: c.faint, letterSpacing: 0 }]}>{s.howXp}</Text>
    </ScrollView>
  );
}

// A small strip for the top of Today: the avatar, level, XP bar and streak. Tap opens the Hero tab.
export function HeroStrip({ s, c, onPress }: { s: Strings; c: Colors; onPress: () => void }) {
  const h = useHero();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${s.heroLevel(h.level)}, ${s.heroStreak(h.streak)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.strip, { backgroundColor: c.panel, borderColor: c.line }, pressed && { opacity: 0.75 }]}>
      <View style={[styles.mini, { backgroundColor: c.raised }]}>
        <Avatar stage={h.stage.index} size={44} accent={c.accent} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text style={{ color: c.accent, fontFamily: mono, fontWeight: '700', fontSize: 15 }}>LV {h.level}</Text>
          <Text style={[T.small, { color: c.muted, flex: 1 }]} numberOfLines={1}>{s.heroStages[h.stage.stage.key][0]}</Text>
          <Text style={[T.small, { color: h.streak ? c.now : c.faint, fontWeight: '700' }]}>🔥 {h.streak}</Text>
        </View>
        <View style={[styles.xpTrack, { backgroundColor: c.code, borderColor: c.line, height: 8 }]}>
          <View style={[styles.xpFill, { width: `${Math.round((100 * h.into) / h.need)}%`, backgroundColor: c.accent }]} />
        </View>
        <Text style={[T.tiny, { color: c.faint, letterSpacing: 0 }]}>{s.heroXp(h.into, h.need)}{h.todayXp ? ` · +${h.todayXp}` : ''}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 40, gap: 12 },
  card: { borderWidth: 1, borderRadius: 4, padding: 16 },
  heroCard: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  stageGlow: { borderWidth: 1, borderRadius: 4, padding: 4, alignItems: 'center', justifyContent: 'center' },
  xpTrack: { height: 12, borderRadius: 2, borderWidth: 1, overflow: 'hidden', marginTop: 6 },
  xpFill: { height: '100%' },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6, flexWrap: 'wrap' },
  flame: { fontSize: 18 },
  garden: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 4, padding: 12 },
  sheet: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { width: '31%', flexGrow: 1, borderWidth: 1, borderRadius: 4, padding: 10, alignItems: 'center', gap: 4 },
  statValue: { fontSize: 34, fontWeight: '800', fontFamily: mono, lineHeight: 40 },
  mod: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 1 },
  statTrack: { height: 4, alignSelf: 'stretch', borderRadius: 2, overflow: 'hidden', marginTop: 4 },
  statFill: { height: 4 },
  statSource: { fontSize: 11, lineHeight: 14, textAlign: 'center' },
  road: { width: 92, borderWidth: 1, borderRadius: 4, padding: 8, alignItems: 'center', gap: 2 },
  input: { borderWidth: 1, borderRadius: 4, padding: 10, fontFamily: mono, fontSize: 14 },
  strip: { flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 1, borderRadius: 4, padding: 10 },
  mini: { width: 52, height: 62, borderRadius: 4, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
