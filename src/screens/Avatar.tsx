// The avatar, drawn from plain views (no image files, no extra library). It shows the character:
// - below 3 in every stat: a round, sleepy couch potato with chips and drool;
// - the body slims down with STR and CON (fitness), abs from 0.6 on;
// - clothes and the right-hand item follow the main stat (armour and a sword, a shield, a robe and a
//   staff, a quill, a book, a coin purse), the left hand holds the second stat's item;
// - tier 2 adds the class's hat, tier 3 a cape and a gold circlet;
// - a running streak (7+ days) gives a glow, a recently broken one tired eyes.
// `size` scales the whole drawing (the base box is 160 × 200).
import { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import type { StatKey } from '../lib/hero';

export type Look = {
  key: string; // class key: potato, STR, CON+INT, polymath …
  main: StatKey | null;
  second: StatKey | null;
  tier: number; // 0, 1, 2
  fitness: number; // 0 round … 1 lean
  streak: number;
  tired: boolean;
};

const SKIN = '#F2C9A0';
const SKIN_DARK = '#D9A877';
const GOLD = '#F2C230';
const OUTFIT: Record<StatKey | 'poly', string> = {
  STR: '#9A2F35', DEX: '#2F7A8E', CON: '#5E6B78', INT: '#3B3BA8', WIS: '#2E6E50', CHA: '#9A6420', poly: '#6C3FC9',
};
const ROBE: StatKey[] = ['INT', 'WIS', 'DEX'];

// Black & white theme: every colour of the drawing is shown as the grey of the same brightness, so
// the parts stay apart by tone while the app keeps to black, white and grey.
function toGrey(color: unknown): unknown {
  if (typeof color !== 'string' || !color.startsWith('#')) return color;
  const hex = color.length === 4 ? color.slice(1).split('').map((d) => d + d).join('') : color.slice(1, 7);
  if (hex.length !== 6) return color;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const level = Math.round(0.299 * r + 0.587 * g + 0.114 * b).toString(16).padStart(2, '0');
  return `#${level}${level}${level}`;
}

function greyStyle(style: unknown): unknown {
  if (Array.isArray(style)) return style.map(greyStyle);
  if (!style || typeof style !== 'object') return style;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(style)) out[key] = /colou?r$/i.test(key) ? toGrey(value) : value;
  return out;
}

function monochrome(node: ReactNode): ReactNode {
  if (Array.isArray(node)) return node.map(monochrome);
  if (!isValidElement(node)) return node;
  const element = node as ReactElement<{ style?: unknown; children?: ReactNode }>;
  return cloneElement(element, { style: greyStyle(element.props.style) }, monochrome(element.props.children));
}

export function Avatar({ look, size = 160, accent = '#9E9E9E' }: { look: Look; size?: number; accent?: string }) {
  const k = size / 160;
  const s = (v: number) => v * k;
  const box = (x: number, y: number, w: number, h: number, extra: ViewStyle = {}): ViewStyle => ({
    position: 'absolute', left: s(x), top: s(y), width: s(w), height: s(h), ...extra,
  });
  const potato = look.key === 'potato';
  const f = potato ? 0 : look.fitness;
  const main = look.main;
  const color = look.key === 'polymath' ? OUTFIT.poly : main ? OUTFIT[main] : '#7D7563';
  const trim = look.second ? OUTFIT[look.second] : GOLD;
  const cx = 80;
  const bw = potato ? 124 : Math.round(112 - 30 * f);
  const bh = potato ? 92 : 86;
  const head = potato ? 60 : 54;
  const headTop = 24;
  const bodyTop = headTop + head - 8;
  const legTop = bodyTop + bh - 14;
  const robe = !potato && main !== null && ROBE.includes(main);
  const flexed = !potato && (f >= 0.6 || main === 'STR');
  const parts: ReactNode[] = [];
  const add = (key: string, style: ViewStyle, child?: ReactNode) => parts.push(<View key={key} style={style}>{child}</View>);

  // --- behind the body: glow, cape -------------------------------------------------------------
  if (look.streak >= 7 && !potato) {
    add('aura', box(cx - 76, 4, 152, 192, { borderRadius: s(76), backgroundColor: accent, opacity: look.streak >= 30 ? 0.2 : 0.11 }));
  }
  if (look.tier >= 2) {
    add('cape', box(cx - bw / 2 - 10, bodyTop + 4, bw + 20, bh + 30, { backgroundColor: trim === GOLD ? '#8A1C2B' : trim, borderRadius: s(8), borderTopLeftRadius: s(30), borderTopRightRadius: s(30), opacity: 0.95 }));
  }

  // --- legs (a robe covers most of them) ------------------------------------------------------
  const legW = potato ? 28 : 20;
  const legH = potato ? 34 : 44;
  for (const side of [-1, 1]) {
    const x = side < 0 ? cx - (potato ? 34 : 24) : cx + (potato ? 6 : 4);
    add(`leg${side}`, box(x, legTop, legW, legH, { backgroundColor: '#2E3A4C', borderRadius: s(8) }));
    add(`boot${side}`, box(x - 4, legTop + legH - 6, legW + 8, 10, { backgroundColor: main === 'CHA' ? '#6B3E12' : '#1B1B22', borderRadius: s(5) }));
  }
  if (robe) add('robe', box(cx - bw / 2 + 2, bodyTop + bh - 24, bw - 4, 46, { backgroundColor: color, borderBottomLeftRadius: s(6), borderBottomRightRadius: s(6) }));

  // --- arms -----------------------------------------------------------------------------------
  const sleeve = potato ? SKIN : robe ? color : SKIN;
  if (flexed) {
    add('armL', box(cx - bw / 2 - 18, bodyTop + 2, 18, 40, { backgroundColor: sleeve, borderRadius: s(9), transform: [{ rotate: '25deg' }] }));
    add('armR', box(cx + bw / 2, bodyTop + 2, 18, 40, { backgroundColor: sleeve, borderRadius: s(9), transform: [{ rotate: '-25deg' }] }));
    add('fistL', box(cx - bw / 2 - 16, bodyTop + 2, 14, 14, { backgroundColor: SKIN_DARK, borderRadius: s(7) }));
    add('fistR', box(cx + bw / 2 + 2, bodyTop + 2, 14, 14, { backgroundColor: SKIN_DARK, borderRadius: s(7) }));
  } else {
    add('armL', box(cx - bw / 2 - 12, bodyTop + 12, 18, 52, { backgroundColor: sleeve, borderRadius: s(9) }));
    add('armR', box(cx + bw / 2 - 6, bodyTop + 12, 18, 52, { backgroundColor: sleeve, borderRadius: s(9) }));
    add('handL', box(cx - bw / 2 - 12, bodyTop + 56, 18, 14, { backgroundColor: SKIN, borderRadius: s(7) }));
    add('handR', box(cx + bw / 2 - 6, bodyTop + 56, 18, 14, { backgroundColor: SKIN, borderRadius: s(7) }));
  }

  // --- body -----------------------------------------------------------------------------------
  add('body', box(cx - bw / 2, bodyTop, bw, bh, { backgroundColor: color, borderRadius: s(f < 0.3 ? bw / 2.2 : 18) }));
  if (f < 0.3) {
    const belly = potato ? bw - 32 : bw - 44;
    add('belly', box(cx - belly / 2, bodyTop + 30, belly, bh - 38, { backgroundColor: SKIN, borderRadius: s(belly / 2), opacity: potato ? 0.95 : 0.85 }));
    add('navel', box(cx - 3, bodyTop + bh / 2 + 6, 6, 6, { backgroundColor: SKIN_DARK, borderRadius: s(3) }));
  }
  if (potato) {
    add('crumb1', box(cx - 30, bodyTop + 22, 10, 6, { backgroundColor: '#C98A3A', borderRadius: s(3), transform: [{ rotate: '20deg' }] }));
    add('crumb2', box(cx + 14, bodyTop + 40, 8, 5, { backgroundColor: '#C98A3A', borderRadius: s(3) }));
  }
  if (f >= 0.6 && !robe) {
    add('abs', box(cx - 15, bodyTop + 24, 30, 44, { flexDirection: 'row', flexWrap: 'wrap', gap: s(4), justifyContent: 'center' }),
      Array.from({ length: 6 }, (_, n) => <View key={n} style={{ width: s(12), height: s(10), borderRadius: s(3), backgroundColor: 'rgba(0,0,0,0.18)' }} />));
  }
  if (!potato) {
    // class details on the body
    if (main === 'STR' || main === 'CON') {
      add('padL', box(cx - bw / 2 - 6, bodyTop - 4, 26, 16, { backgroundColor: '#9AA7B4', borderRadius: s(8) }));
      add('padR', box(cx + bw / 2 - 20, bodyTop - 4, 26, 16, { backgroundColor: '#9AA7B4', borderRadius: s(8) }));
    }
    if (main === 'CHA') {
      add('vest', box(cx - 4, bodyTop + 4, 8, bh - 20, { backgroundColor: '#E8D9B0' }));
      for (const n of [0, 1, 2]) add(`btn${n}`, box(cx - 3, bodyTop + 14 + n * 16, 6, 6, { backgroundColor: GOLD, borderRadius: s(3) }));
    }
    if (look.second) add('sash', box(cx - bw / 2 + 2, bodyTop + 30, bw - 4, 9, { backgroundColor: trim, transform: [{ rotate: '-28deg' }], opacity: 0.95 }));
    add('belt', box(cx - bw / 2 + (robe ? 6 : 0), bodyTop + bh - 28, bw - (robe ? 12 : 0), 8, { backgroundColor: look.tier >= 2 ? GOLD : '#5A3A1A' }));
  }

  // --- items in the hands -----------------------------------------------------------------------
  const rightX = cx + bw / 2 + (flexed ? 8 : 2);
  const leftX = cx - bw / 2 - (flexed ? 24 : 20);
  const handY = flexed ? bodyTop - 6 : bodyTop + 50;
  if (potato) {
    add('chips', box(cx + bw / 2 - 10, bodyTop + 52, 26, 32, { backgroundColor: '#E0412F', borderRadius: s(4), transform: [{ rotate: '-12deg' }], alignItems: 'center', justifyContent: 'center' }),
      <View style={{ width: s(14), height: s(8), borderRadius: s(4), backgroundColor: '#FFD23F' }} />);
  } else {
    if (main) item(main, rightX, handY, 1, look.tier, 'R');
    if (look.second && look.second !== main) item(look.second, leftX, handY, 0.75, 0, 'L');
  }

  function item(stat: StatKey, x: number, y: number, scale: number, tier: number, side: 'L' | 'R') {
    const z = (v: number) => v * scale;
    const id = `${stat}${side}`;
    switch (stat) {
      case 'STR': // sword
        add(`${id}b`, box(x + z(6), y - z(58), z(7), z(64), { backgroundColor: '#C9D6E3', borderRadius: s(2) }));
        add(`${id}g`, box(x - z(2), y + z(4), z(23), z(6), { backgroundColor: tier >= 2 ? GOLD : '#8C6A2E', borderRadius: s(2) }));
        add(`${id}h`, box(x + z(6), y + z(9), z(7), z(14), { backgroundColor: '#5A3A1A', borderRadius: s(2) }));
        break;
      case 'CON': // round shield
        add(`${id}s`, box(x - z(8), y - z(6), z(38), z(38), { backgroundColor: '#7C8794', borderRadius: s(z(19)), borderWidth: s(3), borderColor: tier >= 2 ? GOLD : '#4A5561', alignItems: 'center', justifyContent: 'center' }),
          <View style={{ width: s(z(10)), height: s(z(10)), borderRadius: s(z(5)), backgroundColor: '#D6DEE6' }} />);
        break;
      case 'INT': // staff with a glowing orb
        add(`${id}st`, box(x + z(6), y - z(62), z(6), z(96), { backgroundColor: '#6B4423', borderRadius: s(3) }));
        add(`${id}glow`, box(x - z(6), y - z(80), z(30), z(30), { backgroundColor: accent, opacity: 0.25, borderRadius: s(z(15)) }));
        add(`${id}orb`, box(x + z(1), y - z(73), z(16), z(16), { backgroundColor: accent, borderRadius: s(z(8)) }));
        break;
      case 'WIS': // a book with a sigma, and a floating number
        add(`${id}bk`, box(x - z(4), y - z(2), z(28), z(22), { backgroundColor: '#2E6E50', borderRadius: s(2), borderLeftWidth: s(4), borderColor: '#E8D9B0', alignItems: 'center', justifyContent: 'center' }),
          <Text style={{ color: GOLD, fontSize: s(z(13)), fontWeight: '800' }}>Σ</Text>);
        add(`${id}pi`, box(x, y - z(30), z(22), z(22), { alignItems: 'center', justifyContent: 'center' }),
          <Text style={{ color: accent, fontSize: s(z(16)), fontWeight: '800' }}>π</Text>);
        break;
      case 'DEX': // quill and scroll
        add(`${id}sc`, box(x - z(6), y + z(2), z(30), z(18), { backgroundColor: '#EFE3C2', borderRadius: s(4), borderLeftWidth: s(3), borderRightWidth: s(3), borderColor: '#C9B88E' }));
        add(`${id}q`, box(x + z(10), y - z(34), z(6), z(40), { backgroundColor: '#F5F5F5', borderRadius: s(z(4)), transform: [{ rotate: '20deg' }] }));
        add(`${id}qt`, box(x + z(4), y + z(2), z(3), z(8), { backgroundColor: '#20150F', transform: [{ rotate: '20deg' }] }));
        break;
      case 'CHA': // coin purse and coins
        add(`${id}p`, box(x - z(4), y, z(28), z(26), { backgroundColor: '#7A4A1C', borderRadius: s(z(13)), alignItems: 'center' }),
          <View style={{ width: s(z(12)), height: s(z(4)), backgroundColor: GOLD, marginTop: s(z(3)) }} />);
        for (const n of [0, 1]) add(`${id}c${n}`, box(x + z(2 + n * 14), y - z(18 + n * 10), z(11), z(11), { backgroundColor: GOLD, borderRadius: s(z(6)), borderWidth: s(1), borderColor: '#B08A1A' }));
        break;
    }
  }

  // --- head ------------------------------------------------------------------------------------
  if (potato) add('chin', box(cx - 26, headTop + head - 16, 52, 22, { backgroundColor: SKIN_DARK, borderRadius: s(12) }));
  add('head', box(cx - head / 2, headTop, head, head, { backgroundColor: SKIN, borderRadius: s(head / 2) }));
  add('hair', box(cx - head / 2 + 4, headTop - 2, head - 8, potato ? 14 : 16, { backgroundColor: potato ? '#5B4636' : '#2E2219', borderTopLeftRadius: s(head / 2), borderTopRightRadius: s(head / 2), transform: [{ rotate: potato ? '-8deg' : '0deg' }] }));

  // eyes: sleepy (potato), tired (dark rings), or open; brows from tier 2 on
  if (potato) {
    add('eyeL', box(cx - 17, headTop + 26, 12, 3, { backgroundColor: '#3A2A20', borderRadius: s(2) }));
    add('eyeR', box(cx + 5, headTop + 26, 12, 3, { backgroundColor: '#3A2A20', borderRadius: s(2) }));
  } else {
    if (look.tired) {
      add('ringL', box(cx - 18, headTop + 27, 14, 6, { backgroundColor: '#9C7FA8', borderRadius: s(3), opacity: 0.7 }));
      add('ringR', box(cx + 4, headTop + 27, 14, 6, { backgroundColor: '#9C7FA8', borderRadius: s(3), opacity: 0.7 }));
    }
    const eh = look.tired ? 4 : 8;
    add('eyeL', box(cx - 15, headTop + 22 + (8 - eh), 8, eh, { backgroundColor: '#20150F', borderRadius: s(4) }));
    add('eyeR', box(cx + 7, headTop + 22 + (8 - eh), 8, eh, { backgroundColor: '#20150F', borderRadius: s(4) }));
    if (look.tier >= 1 && !look.tired) {
      add('browL', box(cx - 18, headTop + 17, 13, 3, { backgroundColor: '#20150F', transform: [{ rotate: '12deg' }] }));
      add('browR', box(cx + 5, headTop + 17, 13, 3, { backgroundColor: '#20150F', transform: [{ rotate: '-12deg' }] }));
    }
  }
  // mouth: drooling, flat when tired, otherwise a smile
  if (potato) {
    add('mouth', box(cx - 7, headTop + 36, 14, 11, { backgroundColor: '#7A2E2E', borderRadius: s(7) }));
    add('drool', box(cx + 4, headTop + 44, 4, 9, { backgroundColor: '#9FD3F0', borderRadius: s(2) }));
  } else if (look.tired) {
    add('mouth', box(cx - 7, headTop + 39, 14, 3, { backgroundColor: '#7A2E2E', borderRadius: s(2) }));
  } else {
    add('mouth', box(cx - 9, headTop + 34, 18, 10, { borderBottomWidth: s(3), borderColor: '#7A2E2E', borderRadius: s(9) }));
  }

  // hats: the class's own from tier 2, a gold circlet on top at tier 3
  if (!potato && look.tier >= 1) hat(main ?? 'CON');
  if (!potato && look.tier >= 2 && main !== 'INT') {
    add('circlet', box(cx - 22, headTop - 18, 44, 16, { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }),
      [10, 16, 10].map((h, n) => <View key={n} style={{ width: s(10), height: s(h), backgroundColor: GOLD, borderTopLeftRadius: s(3), borderTopRightRadius: s(3) }} />));
  }

  function hat(stat: StatKey) {
    if (look.key === 'polymath') {
      add('hat', box(cx - head / 2 - 2, headTop + 6, head + 4, 8, { backgroundColor: OUTFIT.poly }));
      return;
    }
    switch (stat) {
      case 'INT': // pointed wizard hat
        add('hatBrim', box(cx - 36, headTop + 2, 72, 9, { backgroundColor: look.tier >= 2 ? GOLD : color, borderRadius: s(4) }));
        add('hatTop', box(cx - 26, headTop - 44, 52, 48, { width: 0, height: 0, borderLeftWidth: s(26), borderRightWidth: s(26), borderBottomWidth: s(48), borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: color }));
        add('hatStar', box(cx - 4, headTop - 22, 10, 10, {}), <Text style={{ color: GOLD, fontSize: s(10) }}>★</Text>);
        break;
      case 'WIS': // hood
        add('hood', box(cx - head / 2 - 6, headTop - 8, head + 12, 34, { backgroundColor: color, borderTopLeftRadius: s(head / 2), borderTopRightRadius: s(head / 2) }));
        break;
      case 'DEX': // cap with a feather
        add('cap', box(cx - head / 2 + 2, headTop - 6, head - 4, 16, { backgroundColor: color, borderTopLeftRadius: s(16), borderTopRightRadius: s(16) }));
        add('feather', box(cx + 14, headTop - 24, 7, 26, { backgroundColor: '#E53946', borderRadius: s(4), transform: [{ rotate: '25deg' }] }));
        break;
      case 'CHA': // wide-brimmed hat
        add('hatBrim', box(cx - 38, headTop + 4, 76, 8, { backgroundColor: '#5A3612', borderRadius: s(4) }));
        add('hatTop', box(cx - 20, headTop - 16, 40, 22, { backgroundColor: '#6B4218', borderTopLeftRadius: s(8), borderTopRightRadius: s(8) }));
        add('hatBand', box(cx - 20, headTop, 40, 5, { backgroundColor: GOLD }));
        break;
      default: // STR, CON: a helmet
        add('helm', box(cx - head / 2 - 2, headTop - 6, head + 4, 22, { backgroundColor: '#9AA7B4', borderTopLeftRadius: s(head / 2), borderTopRightRadius: s(head / 2) }));
        add('helmRidge', box(cx - 3, headTop - 10, 6, 22, { backgroundColor: stat === 'STR' ? '#B8333F' : '#6B7785', borderRadius: s(3) }));
    }
  }

  return (
    <View style={{ width: s(160), height: s(200) }} accessibilityRole="image">
      {monochrome(parts)}
      {potato ? <Text style={[styles.z, { left: s(cx + 26), top: s(4), fontSize: s(18) }]}>z</Text> : null}
      {potato ? <Text style={[styles.z, { left: s(cx + 40), top: s(-8), fontSize: s(13) }]}>z</Text> : null}
      {look.tired && !potato ? <Text style={[styles.z, { left: s(cx + 28), top: s(8), fontSize: s(14), filter: 'grayscale(1)' }]}>💤</Text> : null}
    </View>
  );
}

// A look for previews (the class gallery): a fit-enough body for that class at a tier.
export function previewLook(key: string, tier: number): Look {
  if (key === 'potato') return { key, main: null, second: null, tier: 0, fitness: 0, streak: 0, tired: false };
  const [a, b] = key === 'polymath' ? ['STR', 'INT'] : key.split('+');
  const main = a as StatKey;
  const second = (b as StatKey | undefined) ?? null;
  const fit = main === 'STR' || main === 'CON' || second === 'STR' || second === 'CON' ? 0.75 : 0.45;
  return { key, main, second, tier, fitness: fit, streak: tier >= 2 ? 30 : 0, tired: false };
}

const styles = StyleSheet.create({
  z: { position: 'absolute', color: '#9E9E9E', fontWeight: '700' },
});
