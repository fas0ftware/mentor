import { DEFAULT_HEALTH, fasting, healthXp, longFast, parseHealth, smoking, span, weightSummary, windows } from '../health';
import { hero } from '../hero';
import { parseStudy } from '../study';

const LINE = 'bırakma 2031-01-03; sigara 20; paket 100; omad 17:00-18:00; 36s 2030-12-22..2031-02-16 08:30; boy 180; hedef 80';
const S = parseHealth(LINE).settings;
const t = (s: string) => new Date(s).getTime();

describe('settings', () => {
  it('reads the plan line', () => {
    expect(parseHealth(LINE).bad).toEqual([]);
    expect(S).toMatchObject({ quit: '2031-01-03', perDay: 20, packPrice: 100, eatStart: '17:00', eatEnd: '18:00', longFrom: '2030-12-22', longTo: '2031-02-16', longBreak: '08:30', height: 180, target: 80 });
  });
  it('lists what it cannot read and keeps the rest', () => {
    const r = parseHealth('bırakma yarın; omad 18:00-17:00; boy 180; uçmak 3');
    expect(r.bad).toEqual(['bırakma yarın', 'omad 18:00-17:00', 'uçmak 3']);
    expect(r.settings.height).toBe(180);
  });
  it('lets typed values sit on top of the plan', () => {
    expect(parseHealth('hedef 75', S).settings).toMatchObject({ target: 75, quit: '2031-01-03' });
  });
  it('is found in the study plan', () => {
    expect(parseStudy(`@ Sağlık: ${LINE}\n# Hafta 1 · 2030-12-09\n2030-12-09 Pzt\nYazılım 60 | Git`)).toMatchObject({ health: LINE, errors: [] });
  });
});

describe('smoking', () => {
  it('counts down, then up', () => {
    expect(smoking(DEFAULT_HEALTH, [], Date.now())).toEqual({ state: 'unset' });
    expect(smoking(S, [], t('2031-01-01T12:00:00'))).toMatchObject({ state: 'before', days: 2 });
    const r = smoking(S, [], t('2031-01-05T12:00:00'));
    if (r.state !== 'free') throw new Error('free');
    expect(r.cleanDays).toBe(2);
    expect(r.notSmoked).toBe(50);   // 2.5 days × 20
    expect(r.saved).toBe(250);
    expect(r.reached.map((m) => m.key)).toEqual(['pulse', 'co', 'taste']);
    expect(r.next?.key).toBe('breath');
  });
  it('restarts the counter after a slip but keeps the totals', () => {
    const r = smoking(S, [t('2031-01-04T20:00:00')], t('2031-01-05T20:00:00'));
    if (r.state !== 'free') throw new Error('free');
    expect(Math.round(r.freeMs / 3600000)).toBe(24);
    expect(r.slips).toBe(1);
    expect(r.cleanDays).toBe(1);   // 1 Jan clean, 2 Jan had the slip
    expect(r.notSmoked).toBe(55);   // 2 days 20 h × 20 = 56, less the one smoked
  });
});

describe('fasting', () => {
  it('knows the eating window', () => {
    const r = fasting(S, t('2030-12-18T17:30:00'), []);
    expect(r.state).toBe('eating');
    const f = fasting(S, t('2030-12-18T10:00:00'), []);
    expect(f).toMatchObject({ state: 'fasting', long: false });
    expect(f.hours).toBe(16);
    expect(f.planned).toBe(23);
  });
  it('makes Sundays 36 hours in the range, broken on Monday morning', () => {
    expect(windows(S, '2030-12-22', [])).toEqual([]);
    expect(windows(S, '2030-12-23', []).map((w) => w.kind)).toEqual(['break', 'meal']);
    const f = fasting(S, t('2030-12-22T12:00:00'), []);
    expect(f).toMatchObject({ state: 'fasting', long: true });
    expect(f.planned).toBeCloseTo(38.5);
    expect(f.next?.kind).toBe('break');
    // outside the range: a normal Sunday
    expect(windows(S, '2031-02-23', []).map((w) => w.kind)).toEqual(['meal']);
  });
  it('skips the long fast on garden weekends and in the quit week', () => {
    expect(longFast(S, '2030-12-29', ['2030-12-28'])).toBe('garden');
    expect(longFast(S, '2031-01-05', [])).toBe('quit-week');
    expect(longFast(S, '2031-01-12', [])).toBe('yes');
    expect(windows(S, '2031-01-05', []).map((w) => w.kind)).toEqual(['meal']);
  });
});

describe('weight and the character', () => {
  it('sums the weight', () => {
    const w = weightSummary([{ day: '2030-12-23', kg: 97 }, { day: '2030-12-16', kg: 100 }], S);
    expect(w).toMatchObject({ lost: 3, toGo: 17, progress: 0.15, bmi: 29.9 });
    expect(weightSummary([], S)).toBeNull();
  });
  it('gives XP and discipline for smoke-free days and beaten cravings', () => {
    const sm = smoking(S, [], t('2031-01-05T12:00:00'));
    const cravings = [1, 2, 3, 4, 5, 6, 7].map((h) => t(`2031-01-04T0${h}:00:00`));
    expect(healthXp(sm, cravings)).toEqual({ xp: 2 * 15 + 5 * 5, conDays: 2 });
    const h = hero({ today: '2031-01-05', checkCounts: {}, studyTicks: [], plan: null, garden: [], base: {}, health: { xp: 55, conDays: 10 } });
    expect(h.xp).toBe(55);
    expect(h.stats.find((st) => st.key === 'CON')?.earned).toBe(2);
  });
  it('writes spans', () => {
    expect(span(26 * 3600000, { d: 'g', h: 'sa', m: 'dk' })).toBe('1 g 2 sa');
  });
});
