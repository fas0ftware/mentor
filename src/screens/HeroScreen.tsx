// The Hero tab (0.7): the avatar, level and XP, the streak with garden days, a D&D-style character
// sheet and the level test's starting values.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { heroChanged, lookOf, useHero } from '../heroState';
import { CLASS_KEYS, STATS, TIER_AT, parseBase, titleIndex, type StatKey } from '../lib/hero';
import type { Strings } from '../lib/i18n';
import { dayKey } from '../lib/schedule';
import * as store from '../lib/store';
import { hue, mono, type as T, type Colors } from '../theme';
import { Avatar, previewLook } from './Avatar';
import { Btn } from './TaskCard';

// Each stat has its colour, the same family as the avatar's outfit for that stat.
export const STAT_HUE: Record<StatKey, string> = { STR: 'red', DEX: 'teal', CON: 'orange', INT: 'indigo', WIS: 'green', CHA: 'amber' };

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
  // a plan from the computer may have brought the level test's result: re-read it when the hero changes
  const [seenHero, setSeenHero] = useState(h);
  if (seenHero !== h) {
    setSeenHero(h);
    setBaseText(store.getHeroBase());
  }
  const [note, setNote] = useState('');
  const [gallery, setGallery] = useState(false);
  const gardenToday = garden.includes(today);
  const cls = s.heroClasses[h.cls.key];
  const className = cls.names[h.cls.tier];
  const statName = (k: StatKey | null) => (k ? s.heroStatNames[k][0] : '');
  const title = s.heroTitles[titleIndex(h.level)];
  const upper = (t: string) => t.toLocaleUpperCase(s.lang === 'tr' ? 'tr' : undefined);
  const nextTier = h.cls.key !== 'potato' && h.cls.tier < 2 ? TIER_AT[h.cls.tier + 1] : null;

  const saveBase = () => {
    const { base, bad } = parseBase(baseText);
    store.setHeroBase(baseText);
    setNote(bad.length ? s.heroTestBad(bad.join(', ')) : s.heroTestSaved(Object.keys(base).length));
    heroChanged();
  };

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page}>
      {/* the avatar, class and level */}
      <View style={[styles.card, styles.heroCard, { backgroundColor: c.panel, borderColor: c.line }]}>
        <View style={[styles.stageGlow, { backgroundColor: c.raised, borderColor: c.line }]}>
          <Avatar look={lookOf(h)} size={150} accent={c.accent} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[T.tiny, { color: hue(c, 'violet').fill }]}>{upper(s.heroLevel(h.level))} · {upper(title)}</Text>
          <Text style={[T.h1, { color: c.text, letterSpacing: 1, fontSize: 20 }]}>{className}</Text>
          {h.cls.main ? (
            <Text style={[T.tiny, { color: c.muted }]}>
              {s.heroClassFrom(statName(h.cls.main), h.cls.key === 'polymath' ? null : statName(h.cls.second))} · {s.heroTier(h.cls.tier)}
            </Text>
          ) : null}
          <View style={[styles.xpTrack, { backgroundColor: c.code, borderColor: c.line }]}>
            <View style={[styles.xpFill, { width: `${Math.round((100 * h.into) / h.need)}%`, backgroundColor: hue(c, 'violet').fill }]} />
          </View>
          <Text style={[T.tiny, { color: c.muted }]}>{s.heroXp(h.into, h.need)} · {s.heroTotalXp(h.xp)}</Text>
          <View style={styles.streakRow}>
            <Text style={[styles.flame, { color: c.faint, opacity: h.streak ? 1 : 0.35 }]}>🔥</Text>
            <Text style={[T.body, { color: h.streak ? hue(c, 'orange').fill : c.text, fontWeight: '700' }]}>{s.heroStreak(h.streak)}</Text>
            <Text style={[T.small, { color: c.muted }]}> · {s.heroBest(h.best)}</Text>
          </View>
        </View>
      </View>
      <Text style={[T.small, { color: c.muted, marginTop: -4 }]}>{cls.about}</Text>
      <Text style={[T.small, { color: c.text }]}>
        {nextTier !== null ? s.heroNextTier(nextTier, cls.names[h.cls.tier + 1]) : h.cls.key === 'potato' ? '' : s.heroTopTier}
      </Text>

      {/* the streak: what it gives, what it cost; today; garden days */}
      <View style={[styles.card, { backgroundColor: c.panel, borderColor: c.line, gap: 8 }]}>
        <Text style={[T.body, { color: h.todayXp ? c.good : c.muted, fontWeight: '600' }]}>{s.heroToday(h.todayXp)}</Text>
        <Text style={[T.small, { color: h.bonus ? hue(c, 'orange').fill : c.muted }]}>
          {h.bonus ? `🔥 ${s.heroBonus(Math.round(h.bonus * 100))}` : s.heroNoBonus}
          {h.bonusXp ? ` · ${s.heroBonusTotal(h.bonusXp)}` : ''}
        </Text>
        {h.tired ? <Text style={[T.small, { color: c.bad, fontWeight: '600' }]}>💤 {s.heroTired}</Text> : null}
        {h.missed ? <Text style={[T.small, { color: c.bad }]}>{s.heroLost(h.missed, h.lostXp)}</Text> : null}
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: gardenToday }}
          onPress={() => {
            setGarden(store.toggleGarden(today));
            heroChanged();
          }}
          style={({ pressed }) => [
            styles.garden,
            { borderColor: gardenToday ? c.good : c.line, borderWidth: gardenToday ? 2 : 1, backgroundColor: c.raised },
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
          const lead = st.key === h.cls.main || st.key === h.cls.second;
          const sh = hue(c, STAT_HUE[st.key]).fill;
          return (
            <View key={st.key} style={[styles.stat, { backgroundColor: c.panel, borderColor: lead ? sh : c.line, borderWidth: lead ? 2 : 1, borderTopWidth: 4, borderTopColor: sh }]}>
              <Text style={[T.tiny, { color: sh, fontWeight: '700' }]}>{abbr}</Text>
              <Text style={[styles.statValue, { color: c.text }]}>{st.value}</Text>
              <View style={[styles.mod, { borderColor: c.line, backgroundColor: c.code }]}>
                <Text style={[T.tiny, { color: c.muted }]}>{mod(st.value)}</Text>
              </View>
              <View style={[styles.statTrack, { backgroundColor: c.code }]}>
                <View style={[styles.statFill, { width: `${Math.round(st.progress * 100)}%`, backgroundColor: sh }]} />
              </View>
              <Text style={[styles.statSource, { color: c.muted }]} numberOfLines={2}>{source}</Text>
              <Text style={[styles.statSource, { color: c.faint }]}>{st.key === 'CON' ? s.heroConHelp(st.per) : s.heroStatHelp(st.per)}</Text>
            </View>
          );
        })}
      </View>
      {h.stats.every((st) => st.base === 0) ? <Text style={[T.small, { color: c.muted }]}>{s.heroBaseNote}</Text> : null}

      {/* this class's path, or where a potato can go */}
      <Text style={[T.h2, { color: c.text, marginTop: 6 }]}>{upper(s.heroPath)}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {(h.cls.key === 'potato' ? STATS.map((k) => ({ key: k as string, tier: 0, at: null as number | null })) : [0, 1, 2].map((t) => ({ key: h.cls.key, tier: t, at: TIER_AT[t] as number | null }))).map((p) => {
          const reached = h.cls.key !== 'potato' && p.tier <= h.cls.tier;
          const here = h.cls.key !== 'potato' && p.tier === h.cls.tier;
          return (
            <View key={`${p.key}${p.tier}`} style={[styles.road, { backgroundColor: c.panel, borderColor: here ? c.accent : c.line, opacity: reached || h.cls.key === 'potato' ? 1 : 0.55 }]}>
              <Avatar look={here ? lookOf(h) : previewLook(p.key, p.tier)} size={64} accent={c.accent} />
              <Text style={[T.tiny, { color: reached ? c.text : c.muted, letterSpacing: 0, textAlign: 'center' }]} numberOfLines={2}>
                {s.heroClasses[p.key].names[p.tier]}
              </Text>
              <Text style={[T.tiny, { color: c.faint, letterSpacing: 0 }]}>{p.at !== null ? s.heroLevel(p.at) : s.heroStatNames[p.key][0]}</Text>
            </View>
          );
        })}
      </ScrollView>

      {/* every class */}
      <Pressable accessibilityRole="button" onPress={() => setGallery(!gallery)} style={styles.galleryHead}>
        <Text style={[T.h2, { color: c.text, flex: 1 }]}>{upper(s.heroGallery)} ({CLASS_KEYS.length - 1})</Text>
        <Text style={[T.small, { color: c.accent, fontWeight: '700' }]}>{gallery ? s.heroHide : s.heroShow}</Text>
      </Pressable>
      {gallery ? (
        <View style={{ gap: 8 }}>
          <Text style={[T.small, { color: c.muted }]}>{s.heroGalleryHelp}</Text>
          {CLASS_KEYS.filter((k) => k !== 'potato').map((key) => {
            const info = s.heroClasses[key];
            const stats = key === 'polymath' ? '3 × 6+' : key.split('+').map((x) => s.heroStatNames[x][0]).join(' + ');
            return (
              <View key={key} style={[styles.classRow, { backgroundColor: c.panel, borderColor: key === h.cls.key ? c.accent : c.line }]}>
                <Avatar look={previewLook(key, 1)} size={48} accent={c.accent} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[T.tiny, { color: key === 'polymath' ? hue(c, 'violet').fill : hue(c, STAT_HUE[key.split('+')[0] as StatKey]).fill, fontWeight: '700' }]}>{stats}</Text>
                  <Text style={[T.small, { color: c.text, fontWeight: '600' }]}>{info.names.join(' → ')}</Text>
                  <Text style={[T.tiny, { color: c.muted, letterSpacing: 0 }]}>{info.about}</Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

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
        <Avatar look={lookOf(h)} size={44} accent={c.accent} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text style={{ color: hue(c, 'violet').fill, fontFamily: mono, fontWeight: '700', fontSize: 15 }}>LV {h.level}</Text>
          <Text style={[T.small, { color: c.muted, flex: 1 }]} numberOfLines={1}>{s.heroClasses[h.cls.key].names[h.cls.tier]}</Text>
          <Text style={[T.small, { color: h.streak ? hue(c, 'orange').fill : c.faint, fontWeight: '700', opacity: h.streak ? 1 : 0.6 }]}>🔥 {h.streak}</Text>
        </View>
        <View style={[styles.xpTrack, { backgroundColor: c.code, borderColor: c.line, height: 8 }]}>
          <View style={[styles.xpFill, { width: `${Math.round((100 * h.into) / h.need)}%`, backgroundColor: hue(c, 'violet').fill }]} />
        </View>
        <Text style={[T.tiny, { color: c.faint, letterSpacing: 0 }]}>{s.heroXp(h.into, h.need)}{h.todayXp ? ` · +${h.todayXp}` : ''}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 40, gap: 12 },
  card: { borderWidth: 1, borderRadius: 14, padding: 16 },
  heroCard: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  stageGlow: { borderWidth: 1, borderRadius: 14, padding: 4, alignItems: 'center', justifyContent: 'center' },
  xpTrack: { height: 12, borderRadius: 2, borderWidth: 1, overflow: 'hidden', marginTop: 6 },
  xpFill: { height: '100%' },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6, flexWrap: 'wrap' },
  flame: { fontSize: 18 },
  garden: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, padding: 12 },
  sheet: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { width: '31%', flexGrow: 1, borderWidth: 1, borderRadius: 14, padding: 10, alignItems: 'center', gap: 4 },
  statValue: { fontSize: 34, fontWeight: '800', fontFamily: mono, lineHeight: 40 },
  mod: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 1 },
  statTrack: { height: 4, alignSelf: 'stretch', borderRadius: 2, overflow: 'hidden', marginTop: 4 },
  statFill: { height: 4 },
  statSource: { fontSize: 11, lineHeight: 14, textAlign: 'center' },
  galleryHead: { flexDirection: 'row', alignItems: 'center', marginTop: 6, paddingVertical: 4 },
  classRow: { flexDirection: 'row', gap: 10, alignItems: 'center', borderWidth: 1, borderRadius: 14, padding: 8 },
  road: { width: 96, borderWidth: 1, borderRadius: 14, padding: 8, alignItems: 'center', gap: 2 },
  input: { borderWidth: 1, borderRadius: 14, padding: 10, fontFamily: mono, fontSize: 14 },
  strip: { flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 1, borderRadius: 14, padding: 10 },
  mini: { width: 52, height: 62, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
