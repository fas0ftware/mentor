import { hero } from '../hero';
import { pick } from '../i18n';
import { parseSchedule } from '../schedule';
import { parseStudy } from '../study';
import { withoutClock } from '../wake';
import { areaOf, minutesBy, nextLessons, planned, typedMinutes, weekDays, type Work } from '../work';

const plan = parseStudy(`# Hafta 1 · 2030-01-07 · A
2030-01-07 Pzt
Yazılım 90 | Terminal (1/2)
Siber yazılım 45 | Ağ temelleri
Geometri 60 | Açılar
Spor 30 | Kuvvet
Sağlık 5 | Ölçüm
2030-01-08 Sal
Yazılım 90 | Terminal (2/2)
Spor 20 | Esneme
Freelance 45 | Teklif`);
const w = (x: Partial<Work>): Work => ({ id: 'x', day: '2030-01-08', area: 'software', minutes: 60, text: '', ...x });
const none = new Set<string>();

describe('the work log', () => {
  it('puts subjects into areas', () => {
    expect(['Yazılım', 'Siber yazılım', 'Geometri', 'Türkçe', 'Spor', 'Sağlık', 'Freelance', 'İş', 'Tekrar'].map(areaOf))
      .toEqual(['software', 'cyber', 'math', 'turkish', 'sport', 'diet', 'job', 'job', 'other']);
  });

  it('reads typed hours and minutes', () => {
    expect([typedMinutes('1', '30'), typedMinutes('1,5', ''), typedMinutes('', '45'), typedMinutes('2', '')]).toEqual([90, 90, 45, 120]);
    for (const [h, m] of [['', ''], ['0', '0'], ['x', '5'], ['17', ''], ['-1', '']]) expect(typedMinutes(h, m)).toBeNull();
  });

  it('offers what comes next, whatever the day; sport and diet go by the day', () => {
    const t = (a: Parameters<typeof nextLessons>[2], ticked = none) => nextLessons(plan, ticked, a, '2030-01-08').map((l) => l.text);
    expect(t('software')).toEqual(['Terminal (1/2)', 'Terminal (2/2)']);
    expect(t('software', new Set(['2030-01-07#0']))).toEqual(['Terminal (2/2)']);
    expect(t('sport')).toEqual(['Esneme']);
    expect(t('diet')).toEqual([]);
  });

  it('adds up a week next to the plan', () => {
    const week = weekDays('2030-01-13');
    expect([week[0], week[6]]).toEqual(['2030-01-07', '2030-01-13']);
    expect(minutesBy([w({}), w({ minutes: 30 }), w({ day: '2030-01-14' })], week).software).toBe(90);
    expect(planned(plan, week)).toMatchObject({ software: 180, cyber: 45, math: 60, sport: 50, job: 45 });
  });
});

describe('the log and the character', () => {
  const base = { today: '2030-01-08', checkCounts: {}, plan, garden: [], base: {} };
  it('logged minutes are XP on the day they were done; a finished lesson is not counted twice', () => {
    const work = [w({ minutes: 50, lesson: '2030-01-07#0', done: true })];
    expect(hero({ ...base, studyTicks: ['2030-01-07#0'], work })).toMatchObject({ xp: 50, todayXp: 50, activeDays: 1 });
  });
  it('stats grow with logged time; a kept diet is worth a tick, a missed one nothing', () => {
    const h = hero({ ...base, studyTicks: [], work: [w({ minutes: 225 }), w({ area: 'diet', minutes: 0, ok: true }), w({ area: 'diet', minutes: 0, ok: false })] });
    expect(h.stats.find((s) => s.key === 'INT')?.earned).toBe(1);
    expect(h.xp).toBe(235);
  });
});

it('a schedule of comments only turns the clock off; an empty one does not', () => {
  const off = (t: string) => withoutClock(t, parseSchedule(t).items);
  expect([off('// saat yok'), off(''), off('09:00 Kalk'), off('+1:00 Çalış')]).toEqual([true, false, false, true]);
});

it('speaks the language of the phone, unless Settings says otherwise', () => {
  const lang = (...a: Parameters<typeof pick>) => pick(...a).lang;
  expect([lang('tr-TR'), lang('en-GB'), lang('en-GB', 'tr'), lang('tr-TR', 'en')]).toEqual(['tr', 'en', 'tr', 'en']);
});
