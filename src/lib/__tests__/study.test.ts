import { addDays, adoptBase, behind, dayText, findDay, findWeek, firstDay, lastDay, parseStudy, progress, streak, toggle, totalMinutes } from '../study';
import { pick } from '../i18n';

const PLAN = `// Ders planı
# Hafta 1 · 2026-12-07 · Faz A · temeller
! Terminalde rahatça dolaşıyorum
! Bitti: Bilgisayar nasıl çalışır
2026-12-07 Pzt
Yazılım 90 | Bilgisayar nasıl çalışır (1/2) | Yazilim/01-bilgisayar-nasil-calisir.md
Matematik 60 | Temel kavramlar (1/4) | DGS-Matematik/01-temel-kavramlar.md
Spor 30 | Kalistenik, 3 tur: 5 şınav · 10 squat | Saglik/02-kalistenik.md
2026-12-08 Sal
Yazılım 90 | Bilgisayar nasıl çalışır (2/2) | Yazilim/01-bilgisayar-nasil-calisir.md
Türkçe 40 | Paragraf: 20 soru
2026-12-13 Paz
Tekrar 45 | Haftalık tekrar | defter.md

# Hafta 2 · 2026-12-14 · Faz A · temeller
2026-12-14 Pzt
Yazılım 90 | Terminal (1/4) | Yazilim/02-terminal.md
bu satır anlaşılmıyor
Yazılım 0 | sıfır dakika olmaz
`;

describe('parsing a study plan', () => {
  const plan = parseStudy(PLAN);

  it('reads weeks, goals, days and lessons', () => {
    expect(plan.weeks.map((w) => [w.no, w.start, w.title, w.days.length])).toEqual([
      [1, '2026-12-07', 'Faz A · temeller', 3],
      [2, '2026-12-14', 'Faz A · temeller', 1],
    ]);
    expect(plan.weeks[0].goals).toEqual(['Terminalde rahatça dolaşıyorum', 'Bitti: Bilgisayar nasıl çalışır']);
    const monday = plan.weeks[0].days[0];
    expect(monday.lessons.map((l) => [l.id, l.subject, l.minutes])).toEqual([
      ['2026-12-07#0', 'Yazılım', 90],
      ['2026-12-07#1', 'Matematik', 60],
      ['2026-12-07#2', 'Spor', 30],
    ]);
    expect(monday.lessons[2].text).toBe('Kalistenik, 3 tur: 5 şınav · 10 squat');
    expect(monday.lessons[0].file).toBe('Yazilim/01-bilgisayar-nasil-calisir.md');
    expect(plan.weeks[0].days[1].lessons[1].file).toBe('');
    expect(plan.errors).toEqual([18, 19]);
    expect([firstDay(plan), lastDay(plan)]).toEqual(['2026-12-07', '2026-12-14']);
  });

  it('ignores impossible dates and lessons before any day', () => {
    const p = parseStudy('Yazılım 90 | ortada\n# Hafta 1 · 2026-02-30 · x\n2026-13-01\n2026-12-07\nTürkçe 40 | ok');
    expect(p.weeks).toHaveLength(1);
    expect(p.weeks[0].days[0].lessons.map((l) => l.text)).toEqual(['ok']);
    expect(p.errors).toEqual([1, 2, 3]);
  });

  it('finds a day and its week, also on a day without lessons', () => {
    expect(findDay(plan, '2026-12-08')?.day.lessons).toHaveLength(2);
    expect(findDay(plan, '2026-12-10')).toBeNull();
    expect(findWeek(plan, '2026-12-10')?.no).toBe(1);
    expect(findWeek(plan, '2026-12-14')?.no).toBe(2);
    expect(findWeek(plan, '2026-12-01')).toBeNull();
    expect(findWeek(plan, '2027-01-30')).toBeNull();
  });
});

describe('progress', () => {
  const plan = parseStudy(PLAN);

  it('counts done, due and all per subject', () => {
    const ticked = new Set(['2026-12-07#0', '2026-12-07#1']);
    const p = progress(plan, ticked, '2026-12-08');
    const yaz = p.find((x) => x.subject === 'Yazılım');
    expect(yaz).toEqual({ subject: 'Yazılım', done: 1, due: 2, total: 3, minutesDone: 90 });
    expect(p[0].subject).toBe('Yazılım');
  });

  it('keeps a streak of complete days and skips days without lessons', () => {
    const all = (date: string) => findDay(plan, date)!.day.lessons.map((l) => l.id);
    const ticked = new Set([...all('2026-12-07'), ...all('2026-12-08'), ...all('2026-12-13')]);
    expect(streak(plan, ticked, '2026-12-13')).toBe(3);
    // today not finished yet: the run up to yesterday still counts
    expect(streak(plan, ticked, '2026-12-14')).toBe(3);
    ticked.delete('2026-12-08#1');
    expect(streak(plan, ticked, '2026-12-13')).toBe(1);
    expect(streak(plan, new Set(), '2026-12-08')).toBe(0);
  });

  it('lists what is left from earlier this week', () => {
    expect(behind(plan, new Set(['2026-12-07#0']), '2026-12-08').map((l) => l.id)).toEqual(['2026-12-07#1', '2026-12-07#2']);
    expect(behind(plan, new Set(), '2026-12-07')).toEqual([]);
  });

  it('ticks and unticks', () => {
    expect(toggle(toggle([], 'a'), 'b')).toEqual(['a', 'b']);
    expect(toggle(['a', 'b'], 'a')).toEqual(['b']);
  });
});

describe('the morning note', () => {
  it('says the day in one line per lesson', () => {
    const plan = parseStudy(PLAN);
    const day = findDay(plan, '2026-12-07')!.day;
    expect(totalMinutes(day.lessons)).toBe(180);
    const n = dayText(day, pick('tr-TR'));
    expect(n.title).toBe('Bugün 3 sa çalışma');
    expect(n.body.split('\n')[0]).toBe('Yazılım 90 dk · Bilgisayar nasıl çalışır (1/2)');
    expect(dayText(day, pick('en-US')).title).toBe("Today's study: 3 h");
  });

  it('adds days across months', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
});

describe('the level test line', () => {
  it('is read once, from anywhere outside a lesson, and is not an error', () => {
    const p = parseStudy(`// plan\n@ Karakter: STR 2, DEX 13, CON 5\n@ Seviye testi: INT 9\n${PLAN}`);
    expect(p.base).toBe('STR 2, DEX 13, CON 5');
    expect(p.weeks.length).toBe(2);
    expect(parseStudy(PLAN).base).toBe('');
    expect(parseStudy('@ level test: WIS 4\n').base).toBe('WIS 4');
  });

  it('fills empty values and replaces an earlier plan\'s, never hand-typed ones', () => {
    const t = 'STR 2, DEX 13';
    expect(adoptBase(t, '', '')).toBe(t);
    expect(adoptBase(t, '  ', '')).toBe(t);
    expect(adoptBase(t, t, t)).toBeNull(); // nothing new
    expect(adoptBase('STR 4, DEX 13', t, t)).toBe('STR 4, DEX 13'); // a retest
    expect(adoptBase(t, 'STR 5', t)).toBeNull(); // typed by hand after the plan set it
    expect(adoptBase(t, 'STR 5', '')).toBeNull(); // typed by hand before any plan
    expect(adoptBase('', '', '')).toBeNull();
  });
});
