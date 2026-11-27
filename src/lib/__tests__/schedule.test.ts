import { pick } from '../i18n';
import { EXAMPLE_EN, EXAMPLE_TR, endOf, itemFromNotification, itemsFor, lastWeek, nowAndNext, parseDays, parseSchedule, reminders, toText } from '../schedule';

const at = (day: number, h: number, m = 0) => {
  // 2026-11-23 is a Monday
  const d = new Date(2026, 10, 23 + day, h, m);
  return d;
};

describe('parsing a schedule', () => {
  it('reads day headers in Turkish and English', () => {
    expect(parseDays('Hafta içi')).toEqual([0, 1, 2, 3, 4]);
    expect(parseDays('Cmt, Paz')).toEqual([5, 6]);
    expect(parseDays('Pzt-Çar')).toEqual([0, 1, 2]);
    expect(parseDays('Fri-Mon')).toEqual([0, 4, 5, 6]);
    expect(parseDays('# Her gün:')).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(parseDays('Pazartesi ve Cuma')).toEqual([0, 4]);
    expect(parseDays('Kalk')).toBeNull();
  });

  it('reads moments, blocks, days and reports what it does not understand', () => {
    const r = parseSchedule('07:00 Kalk\nHafta sonu\n9.30-11:00 Kahvaltı\n25:00 Olmaz\n12:00-11:00 Ters\nbir şey\n// yorum\n# başlık');
    expect(r.items.map((i) => [i.start, i.end, i.text, i.days.length])).toEqual([
      [420, null, 'Kalk', 7],
      [570, 660, 'Kahvaltı', 2],
    ]);
    expect(r.errors.map((e) => e.line)).toEqual([4, 5, 6]);
  });

  it('reads JSON too', () => {
    const r = parseSchedule('[{"time":"08:00","text":"Kahvaltı","days":["Cmt","Paz"]},{"time":"09:00","end":"10:00","text":"Spor"}]');
    expect(r.items.map((i) => [i.text, i.days])).toEqual([
      ['Kahvaltı', [5, 6]],
      ['Spor', [0, 1, 2, 3, 4, 5, 6]],
    ]);
  });

  it('the examples parse cleanly and survive a round trip', () => {
    for (const ex of [EXAMPLE_TR, EXAMPLE_EN]) {
      const r = parseSchedule(ex);
      expect(r.errors).toEqual([]);
      expect(r.items.length).toBeGreaterThan(10);
      const again = parseSchedule(toText(r.items));
      expect(again.items.map((i) => [i.start, i.end, i.text, i.days])).toEqual(r.items.map((i) => [i.start, i.end, i.text, i.days]));
    }
  });
});

describe('now and next', () => {
  const { items } = parseSchedule('Hafta içi\n07:00 Kalk\n09:00-12:00 Çalış\n12:00 Yemek\n13:00 Proje\nHafta sonu\n10:00 Kahvaltı');

  it('finds the current block, its progress and the next item', () => {
    const r = nowAndNext(items, at(0, 10, 30));
    expect(r.now?.text).toBe('Çalış');
    expect(r.next?.text).toBe('Yemek');
    expect(r.progress).toBeCloseTo(0.5);
  });

  it('an item without an end lasts until the next one', () => {
    const monday = itemsFor(items, 0);
    expect(endOf(monday[0], monday)).toBe(540);
    expect(nowAndNext(items, at(0, 8, 0)).now?.text).toBe('Kalk');
    expect(nowAndNext(items, at(0, 6, 0)).now).toBeNull();
  });

  it('weekends get their own day', () => {
    expect(nowAndNext(items, at(5, 9, 0)).next?.text).toBe('Kahvaltı');
    expect(itemsFor(items, 6).map((i) => i.text)).toEqual(['Kahvaltı']);
  });
});

describe('reminders', () => {
  const s = pick('tr');
  const { items } = parseSchedule('Pzt\n00:05 Gece\n09:00-12:00 Çalış\n13:00 Yemek');

  it('one at each start, and hourly inside long blocks', () => {
    const r = reminders(items, { hourly: true, lead: 0, strings: s });
    expect(r.map((x) => [x.day, x.minute])).toEqual([
      [0, 5], [0, 540], [0, 600], [0, 660], [0, 780],
    ]);
    expect(r[2].body).toContain('2/3');
    expect(r[1].title).toBe('09:00 · Çalış');
    expect(reminders(items, { hourly: false, lead: 0, strings: s })).toHaveLength(3);
  });

  it('a lead before midnight moves to the day before', () => {
    const r = reminders(items, { hourly: false, lead: 10, strings: s });
    expect(r[0]).toMatchObject({ day: 6, minute: 1435 });
    expect(r[1]).toMatchObject({ day: 0, minute: 530 });
    expect(r[1].body).toContain('10 dk sonra');
  });

  it('never more than the cap', () => {
    const many = parseSchedule(Array.from({ length: 100 }, (_, i) => `${String(i % 24).padStart(2, '0')}:${String(i % 60).padStart(2, '0')} x${i}`).join('\n'));
    expect(reminders(many.items, { hourly: true, lead: 0, strings: s }).length).toBeLessThanOrEqual(400);
  });
});

describe('the week and notification ticks', () => {
  const { items } = parseSchedule('Hafta içi\n07:00 Kalk\n09:00 Çalış\nHafta sonu\n10:00 Kahvaltı');
  it('counts ticked items per day for the last 7 days', () => {
    const today = new Date(2026, 10, 27); // Friday
    const mon = itemsFor(items, 0);
    const w = lastWeek(items, { '2026-11-23': [mon[0].id, mon[1].id], '2026-11-27': [mon[0].id] }, today);
    expect(w.days.map((d) => d.key)).toEqual(['2026-11-21', '2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27']);
    expect(w.days[2]).toMatchObject({ done: 2, total: 2 });
    expect(w.days[0]).toMatchObject({ day: 5, total: 1, done: 0 });
    expect(w.percent).toBe(Math.round((3 / 12) * 100));
  });
  it('reads the item from a reminder id', () => {
    expect(itemFromNotification('sched|01234-420-0-4|2|start')).toBe('01234-420-0-4');
    expect(itemFromNotification('task|olympos:x')).toBe('');
  });
});
