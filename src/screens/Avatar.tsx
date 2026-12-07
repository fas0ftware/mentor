// The avatar, drawn from plain views (no image files, no extra library). Seven stages by streak:
// 0 a sleepy, round couch potato with chips; 1 awake; 2 headband; 3 slimmer with abs; 4 sword;
// 5 cape; 6 crown and a glow. `size` scales the whole drawing (the base box is 160 × 200).
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

const SKIN = '#F2C9A0';
const SKIN_DARK = '#D9A877';
const SHIRT = ['#7D7563', '#6B7F8F', '#3D7BD9', '#23A36A', '#B8333F', '#6C3FC9', '#C9971A'];
const PANTS = ['#4A4F5C', '#3E4A5A', '#2E3F57', '#26344A', '#2B2B33', '#22202E', '#2A2316'];
const BODY_W = [124, 110, 96, 84, 82, 82, 82];
const BODY_H = [92, 88, 84, 82, 84, 86, 88];

export function Avatar({ stage, size = 160, accent = '#4DFFB0' }: { stage: number; size?: number; accent?: string }) {
  const i = Math.max(0, Math.min(6, stage));
  const k = size / 160;
  const s = (v: number) => v * k;
  const bw = BODY_W[i];
  const bh = BODY_H[i];
  const head = i === 0 ? 60 : 54;
  const cx = 80;
  const headTop = 22;
  const bodyTop = headTop + head - 8;
  const legTop = bodyTop + bh - 14;
  const box = (x: number, y: number, w: number, h: number, extra: ViewStyle): ViewStyle => ({
    position: 'absolute', left: s(x), top: s(y), width: s(w), height: s(h), ...extra,
  });

  return (
    <View style={{ width: s(160), height: s(200) }} accessibilityRole="image">
      {i === 6 ? <View style={box(cx - 74, 6, 148, 190, { borderRadius: s(74), backgroundColor: accent, opacity: 0.12 })} /> : null}
      {i >= 5 ? <View style={box(cx - bw / 2 - 10, bodyTop + 4, bw + 20, bh + 26, { backgroundColor: '#8A1C2B', borderRadius: s(10), borderTopLeftRadius: s(30), borderTopRightRadius: s(30) })} /> : null}

      {/* legs */}
      <View style={box(cx - (i === 0 ? 34 : 24), legTop, i === 0 ? 28 : 20, i === 0 ? 34 : 44, { backgroundColor: PANTS[i], borderRadius: s(8) })} />
      <View style={box(cx + (i === 0 ? 6 : 4), legTop, i === 0 ? 28 : 20, i === 0 ? 34 : 44, { backgroundColor: PANTS[i], borderRadius: s(8) })} />
      <View style={box(cx - (i === 0 ? 38 : 28), legTop + (i === 0 ? 28 : 38), i === 0 ? 34 : 28, 10, { backgroundColor: '#1B1B22', borderRadius: s(5) })} />
      <View style={box(cx + (i === 0 ? 4 : 0), legTop + (i === 0 ? 28 : 38), i === 0 ? 34 : 28, 10, { backgroundColor: '#1B1B22', borderRadius: s(5) })} />

      {/* arms: hanging at first, flexed up from stage 3 */}
      {i >= 3 ? (
        <>
          <View style={box(cx - bw / 2 - 18, bodyTop + 2, 18, 40, { backgroundColor: SKIN, borderRadius: s(9), transform: [{ rotate: '25deg' }] })} />
          <View style={box(cx + bw / 2, bodyTop + 2, 18, 40, { backgroundColor: SKIN, borderRadius: s(9), transform: [{ rotate: '-25deg' }] })} />
          <View style={box(cx - bw / 2 - 16, bodyTop + 2, 14, 14, { backgroundColor: SKIN_DARK, borderRadius: s(7) })} />
          <View style={box(cx + bw / 2 + 2, bodyTop + 2, 14, 14, { backgroundColor: SKIN_DARK, borderRadius: s(7) })} />
        </>
      ) : (
        <>
          <View style={box(cx - bw / 2 - 12, bodyTop + 12, 18, 52, { backgroundColor: SKIN, borderRadius: s(9) })} />
          <View style={box(cx + bw / 2 - 6, bodyTop + 12, 18, 52, { backgroundColor: SKIN, borderRadius: s(9) })} />
        </>
      )}

      {/* body: a round belly at first */}
      <View style={box(cx - bw / 2, bodyTop, bw, bh, { backgroundColor: SHIRT[i], borderRadius: s(i <= 1 ? bw / 2 : 18) })} />
      {i <= 1 ? (
        <>
          <View style={box(cx - bw / 2 + 16, bodyTop + 30, bw - 32, bh - 36, { backgroundColor: SKIN, borderRadius: s(bw / 2), opacity: 0.95 })} />
          <View style={box(cx - 3, bodyTop + bh / 2 + 6, 6, 6, { backgroundColor: SKIN_DARK, borderRadius: s(3) })} />
          {i === 0 ? <View style={box(cx - 30, bodyTop + 22, 10, 6, { backgroundColor: '#C98A3A', borderRadius: s(3), transform: [{ rotate: '20deg' }] })} /> : null}
          {i === 0 ? <View style={box(cx + 14, bodyTop + 40, 8, 5, { backgroundColor: '#C98A3A', borderRadius: s(3) })} /> : null}
        </>
      ) : null}
      {i >= 3 ? (
        <View style={box(cx - 15, bodyTop + 24, 30, 44, { flexDirection: 'row', flexWrap: 'wrap', gap: s(4), justifyContent: 'center' })}>
          {Array.from({ length: 6 }, (_, n) => <View key={n} style={{ width: s(12), height: s(10), borderRadius: s(3), backgroundColor: 'rgba(0,0,0,0.18)' }} />)}
        </View>
      ) : null}
      {i >= 4 ? <View style={box(cx - bw / 2, bodyTop + bh - 26, bw, 8, { backgroundColor: '#5A3A1A' })} /> : null}

      {/* chips bag in the potato's hand */}
      {i === 0 ? (
        <View style={box(cx + bw / 2 - 10, bodyTop + 52, 26, 32, { backgroundColor: '#E0412F', borderRadius: s(4), transform: [{ rotate: '-12deg' }], alignItems: 'center', justifyContent: 'center' })}>
          <View style={{ width: s(14), height: s(8), borderRadius: s(4), backgroundColor: '#FFD23F' }} />
        </View>
      ) : null}
      {/* sword from stage 4 */}
      {i >= 4 ? (
        <>
          <View style={box(cx + bw / 2 + 10, bodyTop - 44, 7, 62, { backgroundColor: '#C9D6E3', borderRadius: s(2) })} />
          <View style={box(cx + bw / 2 + 2, bodyTop + 16, 23, 6, { backgroundColor: '#C9971A', borderRadius: s(2) })} />
          <View style={box(cx + bw / 2 + 10, bodyTop + 20, 7, 14, { backgroundColor: '#5A3A1A', borderRadius: s(2) })} />
        </>
      ) : null}

      {/* head */}
      {i === 0 ? <View style={box(cx - 26, headTop + head - 16, 52, 22, { backgroundColor: SKIN_DARK, borderRadius: s(12) })} /> : null}
      <View style={box(cx - head / 2, headTop, head, head, { backgroundColor: SKIN, borderRadius: s(head / 2) })} />
      {/* hair */}
      <View style={box(cx - head / 2 + 4, headTop - 2, head - 8, i === 0 ? 14 : 16, { backgroundColor: i === 0 ? '#5B4636' : '#2E2219', borderTopLeftRadius: s(head / 2), borderTopRightRadius: s(head / 2), transform: [{ rotate: i === 0 ? '-8deg' : '0deg' }] })} />
      {i >= 2 ? <View style={box(cx - head / 2, headTop + 10, head, 8, { backgroundColor: i >= 6 ? accent : '#E53946' })} /> : null}
      {i >= 2 && i < 6 ? <View style={box(cx + head / 2 - 4, headTop + 12, 16, 5, { backgroundColor: '#E53946', transform: [{ rotate: '25deg' }] })} /> : null}

      {/* eyes: sleepy lines, then open, then determined */}
      {i === 0 ? (
        <>
          <View style={box(cx - 17, headTop + 26, 12, 3, { backgroundColor: '#3A2A20', borderRadius: s(2) })} />
          <View style={box(cx + 5, headTop + 26, 12, 3, { backgroundColor: '#3A2A20', borderRadius: s(2) })} />
        </>
      ) : (
        <>
          <View style={box(cx - 15, headTop + 22, 8, i === 1 ? 10 : 8, { backgroundColor: '#20150F', borderRadius: s(4) })} />
          <View style={box(cx + 7, headTop + 22, 8, i === 1 ? 10 : 8, { backgroundColor: '#20150F', borderRadius: s(4) })} />
          {i >= 4 ? (
            <>
              <View style={box(cx - 18, headTop + 17, 13, 3, { backgroundColor: '#20150F', transform: [{ rotate: '15deg' }] })} />
              <View style={box(cx + 5, headTop + 17, 13, 3, { backgroundColor: '#20150F', transform: [{ rotate: '-15deg' }] })} />
            </>
          ) : null}
        </>
      )}
      {/* mouth: open and drooling, flat, then a smile */}
      {i === 0 ? (
        <>
          <View style={box(cx - 7, headTop + 36, 14, 11, { backgroundColor: '#7A2E2E', borderRadius: s(7) })} />
          <View style={box(cx + 4, headTop + 44, 4, 9, { backgroundColor: '#9FD3F0', borderRadius: s(2) })} />
        </>
      ) : i === 1 ? (
        <View style={box(cx - 7, headTop + 39, 14, 3, { backgroundColor: '#7A2E2E', borderRadius: s(2) })} />
      ) : (
        <View style={box(cx - 9, headTop + 34, 18, 10, { borderBottomWidth: s(3), borderColor: '#7A2E2E', borderRadius: s(9) })} />
      )}

      {/* crown */}
      {i === 6 ? (
        <View style={box(cx - 20, headTop - 18, 40, 18, { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' })}>
          {[12, 18, 12].map((h, n) => <View key={n} style={{ width: s(10), height: s(h), backgroundColor: '#F2C230', borderTopLeftRadius: s(3), borderTopRightRadius: s(3) }} />)}
        </View>
      ) : null}
      {i === 0 ? <Text style={[styles.z, { left: s(cx + 26), top: s(4), fontSize: s(18) }]}>z</Text> : null}
      {i === 0 ? <Text style={[styles.z, { left: s(cx + 40), top: s(-8), fontSize: s(13) }]}>z</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  z: { position: 'absolute', color: '#8AA1B4', fontWeight: '700' },
});
