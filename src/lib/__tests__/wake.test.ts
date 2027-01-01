import { fasting, parseHealth, windows } from '../health';
import { dayReminders, EXAMPLE_WAKE_EN, EXAMPLE_WAKE_TR, nowIn, parseSchedule, reminders, timeText, toText, type Item } from '../schedule';
import { bedtime, isAwake, isQuiet, minuteOf, resolve, timeOf, usesWake, wakeOn, wakeUp } from '../wake';

const at = (d: number, h: number, m = 0) => new Date(2030, 0, d, h, m).getTime(); // 2030-01-01 is a Tuesday
const { items } = parseSchedule('Her gün\n+0:00 Kalk\n+0:30-2:00 Çalış\n+15:00 Yat\nÇar\n+3:00 Çarşamba işi\nHer gün\n09:00 Randevu');
const strings = { startsNow: 'now', startsIn: (m: number) => `${m}`, still: (n: number, of: number) => `${n}/${of}`, until: (t: string) => t };
const texts = (l: Item[]) => l.map((i) => i.text);

describe('a schedule counted from waking', () => {
  it('reads +H:MM lines, and writes them back the same', () => {
    expect(items.filter((i) => i.rel).map((i) => [i.start, i.end, timeText(i)])).toEqual([[0, null, '+0:00'], [30, 120, '+0:30–2:00'], [180, null, '+3:00'], [900, null, '+15:00']]);
    expect(parseSchedule('+2:00-1:00 ters\n+25:00 olmaz').errors).toHaveLength(2);
    for (const ex of [EXAMPLE_WAKE_TR, EXAMPLE_WAKE_EN]) {
      const r = parseSchedule(ex);
      expect(r.errors).toEqual([]);
      expect(toText(parseSchedule(toText(r.items)).items)).toBe(toText(r.items));
    }
    expect(usesWake(items)).toBe(true);
    expect(usesWake(parseSchedule('09:00 Kalk').items)).toBe(false);
  });

  it('turns them into clock times from the waking, also past midnight', () => {
    const w = wakeUp(at(1, 15, 20), null);
    expect(w.day).toBe('2030-01-01');
    const day = resolve(items, w);
    expect(texts(day)).toEqual(['Kalk', 'Çalış', 'Yat', 'Randevu']); // Tuesday; the 09:00 before the waking is next morning's
    expect(day.map((i) => new Date(timeOf(w, i.start)).getHours())).toEqual([15, 15, 6, 9]);
    expect(nowIn(day, minuteOf(w, at(1, 16)))).toMatchObject({ now: { text: 'Çalış' }, next: { text: 'Yat' } });
    expect(nowIn(day, minuteOf(w, at(2, 1)))).toMatchObject({ next: { text: 'Yat' } }); // after midnight still that day
    expect(bedtime(items, w)).toBe(15 * 60 + 20 + 900);
  });

  it('a fixed time earlier on the same morning stays in the past', () => {
    expect(texts(resolve(items, wakeUp(at(1, 10), null)))[0]).toBe('Randevu');
  });

  it('reminders follow the waking; lead and hourly work as before', () => {
    const w = wakeUp(at(1, 23), null), list = dayReminders(resolve(items, w), 1, { hourly: true, lead: 5, strings });
    const work = list.filter((r) => r.title.includes('Çalış'));
    expect(work.map((r) => new Date(timeOf(w, r.minute)).toTimeString().slice(0, 5))).toEqual(['23:25', '00:30']);
    expect(work[0].title).toBe('23:30 · Çalış');
  });

  it('a clock schedule keeps its weekly reminders', () => {
    const r = reminders(parseSchedule('Pzt\n00:05 Erken').items, { hourly: false, lead: 10, strings });
    expect(r).toMatchObject([{ day: 6, minute: 1435 }]);
  });
});

describe('which day it is', () => {
  it('a broken night is the same day, a real waking the next one', () => {
    const a = wakeUp(at(3, 8), null);
    expect(wakeUp(at(3, 14), a)).toEqual({ day: '2030-01-03', at: at(3, 14) });
    expect(wakeUp(at(4, 11), a).day).toBe('2030-01-04');
    const late = wakeUp(at(3, 22), null);
    expect(wakeUp(at(4, 3), late).day).toBe('2030-01-03'); // woke once in between
  });

  it('two wakings on one date are two days; no lessons are lost or done twice', () => {
    const a = wakeUp(at(3, 1), null), b = wakeUp(at(3, 23), a), c = wakeUp(at(4, 21), b);
    expect([a.day, b.day, c.day]).toEqual(['2030-01-03', '2030-01-04', '2030-01-05']);
  });

  it('a day ends twenty hours after waking', () => {
    const a = wakeUp(at(3, 8), null);
    expect(isAwake(a, at(4, 3))).toBe(true);
    expect(isAwake(a, at(4, 5))).toBe(false);
    expect(isAwake(null, at(4, 5))).toBe(false);
  });

  it('is quiet before waking and after bedtime, never with a clock schedule', () => {
    const a = wakeUp(at(3, 8), null);
    expect([isQuiet(items, null, at(3, 7)), isQuiet(items, a, at(3, 12)), isQuiet(items, a, at(3, 23, 1)), isQuiet(items, a, at(4, 9))]).toEqual([true, false, true, true]);
    expect(isQuiet(parseSchedule('09:00 Kalk').items, null, at(3, 7))).toBe(false);
  });
});

describe('meals counted from waking', () => {
  const S = parseHealth('omad +9:00-10:00; 36s 2030-01-06..2030-02-03 +0:30');
  it('reads them, and refuses a mix or a backward one', () => {
    expect(S).toMatchObject({ bad: [], settings: { eatStart: '+09:00', eatEnd: '+10:00', longBreak: '+00:30' } });
    expect(parseHealth('omad +9:00-8:00').bad).toHaveLength(1);
    expect(parseHealth('omad 17:00-+18:00').bad).toHaveLength(1);
  });

  it('the window moves with the waking; an unknown day is guessed from the last one', () => {
    const log = { '2030-01-02': at(2, 14) }, wake = (d: string) => wakeOn(d, log);
    expect(windows(S.settings, '2030-01-02', [], wake)).toEqual([{ start: at(2, 23), end: at(3, 0), kind: 'meal' }]);
    expect(windows(S.settings, '2030-01-03', [], wake)[0].start).toBe(at(3, 23));
    expect(fasting(S.settings, at(2, 23, 30), [], wake).state).toBe('eating');
    expect(windows(S.settings, '2030-01-07', [], wake)[0]).toMatchObject({ start: at(7, 14, 30), kind: 'break' });
    expect(wakeOn('2030-01-02', {})).toBeUndefined();
  });
});
