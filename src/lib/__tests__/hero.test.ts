import { hero, levelOf, parseBase, stageOf, statOf, xpFor, type HeroInput } from '../hero';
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
    expect(h.stage.stage.key).toBe('potato');
    expect(h.stats.map((s) => s.value)).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it('gives a lesson its minutes and a program tick 10 XP', () => {
    const h = hero({ ...base, studyTicks: ['2026-12-07#0', '2026-12-07#0', '2026-12-08#1', 'nope#9'], checkCounts: { '2026-12-08': 3 } });
    expect(h.xp).toBe(90 + 30 + 30);
    expect(h.todayXp).toBe(60);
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

  it('changes the avatar with the streak', () => {
    expect([0, 2, 3, 7, 29, 30, 100, 400].map((n) => stageOf(n).stage.key)).toEqual(
      ['potato', 'potato', 'waking', 'rookie', 'fit', 'warrior', 'legend', 'legend']);
    expect(stageOf(3).next?.at).toBe(7);
    expect(stageOf(100).next).toBeNull();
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
