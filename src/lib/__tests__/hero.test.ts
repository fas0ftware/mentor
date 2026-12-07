import { CLASS_KEYS, classOf, hero, levelOf, parseBase, statOf, xpFor, type HeroInput, type StatKey } from '../hero';
import { parseStudy } from '../study';

const PLAN = parseStudy(`# Hafta 1 · 2026-12-07 · Faz A
2026-12-07 Pzt
Yazılım 90 | Bilgisayar (1/2)
Matematik 60 | Temel kavramlar (1/4)
Spor 30 | Kalistenik
2026-12-08 Sal
Yazılım 90 | Bilgisayar (2/2)
Freelance 30 | Platformlar
`);

const base: HeroInput = { today: '2026-12-08', checkCounts: {}, studyTicks: [], plan: PLAN, garden: [], base: {} };

describe('levels', () => {
  it('needs 100, then 200, 300 … more XP per level', () => {
    expect([0, 1, 2, 3, 10].map(xpFor)).toEqual([0, 100, 300, 600, 5500]);
    expect(levelOf(0)).toEqual({ level: 0, into: 0, need: 100 });
    expect(levelOf(99).level).toBe(0);
    expect(levelOf(100)).toEqual({ level: 1, into: 0, need: 200 });
    expect(levelOf(650)).toEqual({ level: 3, into: 50, need: 400 });
  });
});

describe('the character', () => {
  it('starts at level 0 with every stat at 0 and the couch potato', () => {
    const h = hero(base);
    expect([h.xp, h.level, h.streak, h.best]).toEqual([0, 0, 0, 0]);
    expect(h.cls.key).toBe('potato');
    expect(h.fitness).toBe(0);
    expect(h.stats.map((s) => s.value)).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it('gives a lesson its minutes and a program tick 10 XP', () => {
    const h = hero({ ...base, studyTicks: ['2026-12-07#0', '2026-12-07#0', '2026-12-08#1', 'nope#9'], checkCounts: { '2026-12-08': 3 } });
    expect(h.xp).toBe(90 + 30 + 30 + 3); // day 2 of the streak: +5% of 60
    expect(h.todayXp).toBe(63);
    expect(h.level).toBe(1);
  });

  it('counts a streak back from today; an empty today does not break it', () => {
    const counts = { '2026-12-01': 1, '2026-12-03': 1, '2026-12-04': 1, '2026-12-05': 1, '2026-12-06': 1, '2026-12-07': 1 };
    expect(hero({ ...base, checkCounts: counts }).streak).toBe(5);
    expect(hero({ ...base, checkCounts: { ...counts, '2026-12-08': 2 } }).streak).toBe(6);
    expect(hero({ ...base, today: '2026-12-09', checkCounts: counts }).streak).toBe(0);
    expect(hero({ ...base, checkCounts: counts }).best).toBe(5);
  });

  it('skips garden days: they neither break nor extend the streak', () => {
    const counts = { '2026-12-04': 1, '2026-12-05': 1, '2026-12-07': 1 };
    expect(hero({ ...base, checkCounts: counts }).streak).toBe(1);
    const h = hero({ ...base, checkCounts: counts, garden: ['2026-12-06'] });
    expect([h.streak, h.best]).toEqual([3, 3]);
  });

  it('rewards a streak with bonus XP and charges for missed days', () => {
    // three program ticks (30 XP) a day: 0%, 5%, 10% bonus on days 1-3
    const run = { '2026-12-05': 3, '2026-12-06': 3, '2026-12-07': 3 };
    const h = hero({ ...base, checkCounts: run });
    expect([h.bonusXp, h.lostXp, h.xp, h.missed, h.tired]).toEqual([2 + 3, 0, 95, 0, false]);
    expect(h.bonus).toBeCloseTo(0.15); // today, if something gets ticked
    // a gap on the 6th: the streak restarts, 40 XP lost, CON loses two days, "tired"
    const gap = hero({ ...base, checkCounts: { '2026-12-05': 3, '2026-12-07': 3 } });
    expect([gap.streak, gap.missed, gap.lostXp, gap.xp, gap.tired]).toEqual([1, 1, 40, 20, true]);
    // the same gap as a garden day costs nothing
    const g = hero({ ...base, checkCounts: { '2026-12-05': 3, '2026-12-07': 3 }, garden: ['2026-12-06'] });
    expect([g.streak, g.missed, g.xp]).toEqual([2, 0, 62]);
    // XP never goes below zero, and an old miss is no longer "tired"
    const old = hero({ ...base, today: '2026-12-20', checkCounts: { '2026-12-01': 1, '2026-12-20': 1 } });
    expect([old.xp, old.missed]).toEqual([0, 18]);
    const late = hero({ ...base, today: '2026-12-12', checkCounts: { '2026-12-05': 1, '2026-12-07': 1, '2026-12-08': 1, '2026-12-09': 1, '2026-12-10': 1, '2026-12-11': 1 } });
    expect(late.tired).toBe(false);
  });

  it('grows stats from subjects, on top of the level test base', () => {
    expect(['Yazılım', 'Matematik', 'Türkçe', 'Spor', 'Freelance', 'Tekrar'].map(statOf)).toEqual(['INT', 'WIS', 'DEX', 'STR', 'CHA', null]);
    const ticks = Array.from({ length: 12 }, (_, i) => `2026-12-0${(i % 2) + 7}#0`);
    const plan = parseStudy(['# Hafta 1 · 2026-12-01 · x', ...Array.from({ length: 8 }, (_, i) =>
      `2026-12-0${i + 1} X\nYazılım 90 | a\nFreelance 30 | b`)].join('\n'));
    const all = plan.weeks[0].days.flatMap((d) => d.lessons.map((l) => l.id));
    const h = hero({ ...base, today: '2026-12-08', plan, studyTicks: all, base: { INT: 4, STR: 25 } });
    const by = Object.fromEntries(h.stats.map((s) => [s.key, s]));
    expect([by.INT.base, by.INT.earned, by.INT.value]).toEqual([4, 1, 5]); // 8 lessons, 5 a point
    expect(by.INT.progress).toBeCloseTo(3 / 5);
    expect(by.CHA.earned).toBe(2); // 8 freelance lessons, 3 a point
    expect(by.CON.earned).toBe(1); // 8 active days
    expect(by.STR.value).toBe(20); // capped
    expect(ticks.length).toBe(12);
  });
});

describe('the level test result', () => {
  it('reads English and Turkish names', () => {
    expect(parseBase('STR 6, int: 3\nZEK 4\nKAR=2\nDayanıklılık 5')).toEqual({ base: { STR: 6, INT: 4, CHA: 2, CON: 5 }, bad: [] });
    expect(parseBase('LUCK 3, STR 99, STR')).toEqual({ base: {}, bad: ['LUCK 3', 'STR 99', 'STR'] });
  });
});

describe('classes', () => {
  const v = (o: Partial<Record<StatKey, number>>) => ({ STR: 0, DEX: 0, CON: 0, INT: 0, WIS: 0, CHA: 0, ...o });

  it('stays a couch potato until a stat reaches 3', () => {
    expect(classOf(v({ INT: 2, STR: 2 }), 30).key).toBe('potato');
  });

  it('follows the strongest stat, or the strongest two when they are close', () => {
    expect(classOf(v({ INT: 8, WIS: 3 }), 0)).toEqual({ key: 'INT', main: 'INT', second: null, tier: 0 });
    expect(classOf(v({ INT: 8, CON: 6 }), 12)).toEqual({ key: 'CON+INT', main: 'INT', second: 'CON', tier: 1 });
    expect(classOf(v({ STR: 10, CHA: 9 }), 25).key).toBe('STR+CHA');
    expect(classOf(v({ STR: 4, DEX: 2 }), 0).key).toBe('STR'); // second below 3
    expect(classOf(v({ STR: 7, INT: 7, WIS: 6 }), 40)).toEqual({ key: 'polymath', main: 'STR', second: 'INT', tier: 2 });
  });

  it('has a name for every class key', () => {
    expect(CLASS_KEYS).toHaveLength(1 + 6 + 15 + 1);
    expect(new Set(CLASS_KEYS).size).toBe(CLASS_KEYS.length);
  });

  it('gets the class from the stats it earned', () => {
    const plan = parseStudy(['# Hafta 1 · 2026-12-01 · x', ...Array.from({ length: 8 }, (_, i) =>
      `2026-12-0${i + 1} X\nYazılım 90 | a`)].join('\n'));
    const ids = plan.weeks[0].days.flatMap((d) => d.lessons.map((l) => l.id));
    const h = hero({ ...base, plan, studyTicks: ids, base: { INT: 3 } });
    expect(h.cls.key).toBe('INT'); // INT 4, CON 1 (8 active days)
    expect(h.cls.tier).toBe(0);
  });
});
