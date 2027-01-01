// Your daily program as plain text, and what follows from it: what now, what next, and which
// notifications to set. Pure functions (tested); storage and notifications live elsewhere.
//
//   Hafta içi                      <- a day header: which days the lines below are for
//   07:00 Kalk, su iç              <- a moment
//   09:00-12:00 Derin çalışma      <- a block with an end (hourly reminders inside, if on)
//   Cmt, Paz
//   10:00 Kahvaltı
//   Her gün
//   +0:30-2:00 Yazılım             <- counted from waking ("I'm up", lib/wake.ts), not from midnight
//
// Days: Pzt Sal Çar Per Cum Cmt Paz (or Mon..Sun), ranges "Pzt-Cum", lists "Cmt, Paz",
// "Her gün" / "Daily", "Hafta içi" / "Weekdays", "Hafta sonu" / "Weekend".
// Lines starting with "//" are comments. JSON (a list of {time, end?, text, days?}) works too.

export type Item = {
  id: string;
  rel?: true; // counted from waking: start and end are minutes after it
  start: number; // minutes after midnight
  end: number | null; // minutes after midnight, or null (lasts until the next item)
  text: string;
  days: number[]; // 0 = Monday .. 6 = Sunday
};

export type ParseResult = { items: Item[]; errors: { line: number; text: string }[] };

const ALL = [0, 1, 2, 3, 4, 5, 6];
const DAY_NAMES: Record<string, number> = {};
[
  ['pzt', 'pazartesi', 'mon', 'monday'],
  ['sal', 'salı', 'sali', 'tue', 'tuesday'],
  ['çar', 'car', 'çarşamba', 'carsamba', 'wed', 'wednesday'],
  ['per', 'perşembe', 'persembe', 'thu', 'thursday'],
  ['cum', 'cuma', 'fri', 'friday'],
  ['cmt', 'cumartesi', 'sat', 'saturday'],
  ['paz', 'pazar', 'sun', 'sunday'],
].forEach((names, i) => names.forEach((n) => (DAY_NAMES[n] = i)));
const GROUPS: Record<string, number[]> = {
  'her gün': ALL, 'hergün': ALL, 'her gun': ALL, daily: ALL, everyday: ALL, 'every day': ALL,
  'hafta içi': [0, 1, 2, 3, 4], 'hafta ici': [0, 1, 2, 3, 4], weekdays: [0, 1, 2, 3, 4],
  'hafta sonu': [5, 6], weekend: [5, 6],
};
export const SHORT_DAYS = { tr: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'], en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };

const LINE = /^(\d{1,2})[:.](\d{2})(?:\s*[-–—]\s*(\d{1,2})[:.](\d{2}))?\s+(.+)$/;
const AFTER = /^\+\s*(\d{1,2})[:.](\d{2})(?:\s*[-–—]\s*\+?(\d{1,2})[:.](\d{2}))?\s+(.+)$/;
const MAX_ITEMS = 120;

function clock(h: string, m: string): number | null {
  const hh = Number(h);
  const mm = Number(m);
  return hh <= 23 && mm <= 59 ? hh * 60 + mm : hh === 24 && mm === 0 ? 1440 : null;
}

export function parseDays(header: string): number[] | null {
  const text = header.toLocaleLowerCase('tr').replace(/^#+\s*/, '').replace(/:$/, '').trim();
  if (GROUPS[text]) return GROUPS[text];
  const days = new Set<number>();
  for (const part of text.split(/\s*[,/&]\s*|\s+ve\s+|\s+and\s+/)) {
    if (!part) continue;
    const range = part.split(/\s*[-–]\s*/);
    if (range.length === 2 && range[0] in DAY_NAMES && range[1] in DAY_NAMES) {
      let d = DAY_NAMES[range[0]];
      for (let i = 0; i < 7; i++) {
        days.add(d);
        if (d === DAY_NAMES[range[1]]) break;
        d = (d + 1) % 7;
      }
    } else if (part in DAY_NAMES) {
      days.add(DAY_NAMES[part]);
    } else if (GROUPS[part]) {
      GROUPS[part].forEach((x) => days.add(x));
    } else {
      return null;
    }
  }
  return days.size ? [...days].sort() : null;
}

function idFor(days: number[], start: number, text: string, n: number) {
  return `${days.join('')}-${start}-${n}-${text.length}`;
}

export function parseSchedule(input: string): ParseResult {
  const text = input.replace(/\r/g, '').trim();
  if (text.startsWith('[')) return parseJson(text);
  const items: Item[] = [];
  const errors: ParseResult['errors'] = [];
  let days = ALL;
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('//')) return;
    const after = AFTER.exec(line);
    const m = after ?? LINE.exec(line);
    if (m) {
      const start = clock(m[1], m[2]);
      const end = m[3] !== undefined ? clock(m[3], m[4]) : null;
      if (start === null || start >= 1440 || (m[3] !== undefined && (end === null || end <= start))) {
        errors.push({ line: i + 1, text: line });
        return;
      }
      if (items.length < MAX_ITEMS) {
        const t = m[5].trim().slice(0, 140);
        items.push({ id: `${after ? 'w' : ''}${idFor(days, start, t, items.length)}`, ...(after ? { rel: true as const } : {}), start, end, text: t, days });
      }
      return;
    }
    const d = parseDays(line);
    if (d) days = d;
    else if (!line.startsWith('#')) errors.push({ line: i + 1, text: line });
  });
  return { items: sortItems(items), errors };
}

function parseJson(text: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { items: [], errors: [{ line: 1, text: 'JSON' }] };
  }
  if (!Array.isArray(data)) return { items: [], errors: [{ line: 1, text: 'JSON' }] };
  const lines: string[] = [];
  for (const row of data.slice(0, MAX_ITEMS)) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const days = Array.isArray(r.days) ? r.days.join(', ') : typeof r.days === 'string' ? r.days : 'Her gün';
    lines.push(String(days), `${r.time ?? ''}${r.end ? `-${r.end}` : ''} ${r.text ?? ''}`);
  }
  return parseSchedule(lines.join('\n'));
}

export function sortItems(items: Item[]): Item[] {
  return [...items].sort((a, b) => a.start - b.start || a.text.localeCompare(b.text));
}

export const weekday = (d: Date) => (d.getDay() + 6) % 7; // Monday = 0

export function itemsFor(items: Item[], day: number): Item[] {
  return sortItems(items.filter((i) => i.days.includes(day)));
}

// When an item ends: its own end, else the next item's start that day, else midnight.
export function endOf(item: Item, sameDay: Item[]): number {
  if (item.end !== null) return item.end;
  const next = sameDay.find((x) => x.start > item.start);
  return next ? next.start : Math.max(1440, item.start + 60);
}

export function nowAndNext(items: Item[], at: Date): { now: Item | null; next: Item | null; progress: number } {
  return nowIn(itemsFor(items, weekday(at)), at.getHours() * 60 + at.getMinutes());
}

/** The same for one day's items at a minute of that day. */
export function nowIn(today: Item[], m: number): { now: Item | null; next: Item | null; progress: number } {
  let now: Item | null = null;
  for (const it of today) if (it.start <= m && m < endOf(it, today)) now = it;
  const next = today.find((it) => it.start > m) ?? null;
  const progress = now ? Math.min(1, (m - now.start) / Math.max(1, endOf(now, today) - now.start)) : 0;
  return { now, next, progress };
}

export const fmt = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** An item's time as it is written: "09:00–12:00", or "+1:00–2:30" after waking. */
export function timeText(it: Item, dash = '–'): string {
  const f = (m: number) => (it.rel ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : fmt(m));
  return `${it.rel ? '+' : ''}${f(it.start)}${it.end !== null ? `${dash}${f(it.end)}` : ''}`;
}

export function toText(items: Item[], lang: 'tr' | 'en' = 'tr'): string {
  const names = SHORT_DAYS[lang];
  const out: string[] = [];
  const groups = new Map<string, Item[]>();
  for (const it of sortItems(items)) {
    const k = it.days.join(',');
    groups.set(k, [...(groups.get(k) ?? []), it]);
  }
  for (const [k, list] of groups) {
    const days = k.split(',').map(Number);
    const header = days.length === 7 ? (lang === 'tr' ? 'Her gün' : 'Daily') : days.map((d) => names[d]).join(', ');
    if (out.length) out.push('');
    out.push(header);
    for (const it of list) out.push(`${timeText(it, '-')} ${it.text}`);
  }
  return out.join('\n');
}

export type Reminder = { id: string; day: number; minute: number; title: string; body: string };

// The weekly reminders to set: one at the start of every item (minus `lead` minutes), and with
// `hourly` one at every full hour inside a block that has an end. Capped below Android's alarm limit.
type RemindOpts = { hourly: boolean; lead: number; strings: { startsNow: string; startsIn: (m: number) => string; still: (n: number, of: number) => string; until: (t: string) => string } };
export function reminders(items: Item[], opts: RemindOpts, cap = 400): Reminder[] {
  const out: Reminder[] = [];
  for (let day = 0; day < 7; day++) {
    for (const r of dayReminders(itemsFor(items, day), day, opts)) {
      out.push(r.minute < 0 ? { ...r, day: (day + 6) % 7, minute: r.minute + 1440 } : r);
    }
  }
  return out.slice(0, cap);
}

/** One day's reminders; a minute may lie before or after that day's midnight. */
export function dayReminders(today: Item[], day: number, opts: RemindOpts): Reminder[] {
  const out: Reminder[] = [];
  for (const it of today) {
    const end = endOf(it, today);
    const until = it.end !== null || end < 1440 ? opts.strings.until(fmt(end)) : '';
    out.push({
      id: `${it.id}|${day}|start`,
      day,
      minute: it.start - opts.lead,
      title: `${fmt(it.start)} · ${it.text}`,
      body: [opts.lead > 0 ? opts.strings.startsIn(opts.lead) : opts.strings.startsNow, until].filter(Boolean).join(' · '),
    });
    if (opts.hourly && it.end !== null) {
      const hours = Math.floor((it.end - it.start - 1) / 60);
      for (let h = 1; h <= hours; h++) {
        out.push({
          id: `${it.id}|${day}|h${h}`,
          day,
          minute: it.start + h * 60,
          title: `${fmt(it.start + h * 60)} · ${it.text}`,
          body: [opts.strings.still(h + 1, hours + 1), until].filter(Boolean).join(' · '),
        });
      }
    }
  }
  return out;
}

// The same kind of day, counted from waking: for irregular sleep.
export const EXAMPLE_WAKE_TR = `// Saat yok: +1:30, uyandıktan 1,5 saat sonra demek. Kalkınca "Uyandım"a bas.

Her gün
+0:00 Kalk, bir bardak su iç
+0:30-2:00 Derin çalışma: en önemli iş
+2:00 Mola: kalk, yürü
+2:20-3:30 Proje işleri
+4:00 Yemek
+5:00-6:00 Küçük işler
+8:00 Bundan sonra kahve yok
+9:00 Yürüyüş ya da spor
+10:00 Akşam yemeği
+14:30 Ekranı bırak
+15:00 Yat`;

export const EXAMPLE_WAKE_EN = `// No clock: +1:30 means an hour and a half after waking. Tap "I'm up" when you get up.

Daily
+0:00 Get up, drink a glass of water
+0:30-2:00 Deep work: the most important task
+2:00 Break: get up, walk
+2:20-3:30 Project work
+4:00 Meal
+5:00-6:00 Small things
+8:00 No coffee from here on
+9:00 Walk or workout
+10:00 Dinner
+14:30 Screens off
+15:00 Bed`;

export const EXAMPLE_TR = `// Örnek program. Kendi programını yaz ya da yapıştır.
// Biçim: SAAT metin  ya da  BAŞLANGIÇ-BİTİŞ metin
// Gün başlıkları: Hafta içi, Hafta sonu, Her gün, Pzt-Cum, Cmt, Paz ...

Hafta içi
07:00 Kalk, bir bardak su iç
07:15-07:45 Yürüyüş ya da spor
08:00 Kahvaltı
09:00-12:00 Derin çalışma: en önemli iş
12:00-13:00 Öğle yemeği ve mola
13:00-17:00 Proje işleri
17:00 Iris'teki işlere bak
19:00 Akşam yemeği
21:00 Günü kapat: yarının ilk işini yaz
23:00 Ekranları kapat, uyku

Hafta sonu
09:30 Kahvaltı
11:00-13:00 Kendi projen
18:00 Haftayı gözden geçir
23:30 Uyku`;

export const EXAMPLE_EN = `// Example. Write or paste your own.
// Format: TIME text  or  START-END text
// Day headers: Weekdays, Weekend, Daily, Mon-Fri, Sat, Sun ...

Weekdays
07:00 Get up, drink a glass of water
07:15-07:45 Walk or workout
08:00 Breakfast
09:00-12:00 Deep work: the most important task
12:00-13:00 Lunch and a break
13:00-17:00 Project work
17:00 Look at the Iris tasks
19:00 Dinner
21:00 Close the day: write tomorrow's first task
23:00 Screens off, sleep

Weekend
09:30 Breakfast
11:00-13:00 Your own project
18:00 Review the week
23:30 Sleep`;

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// The last 7 days, oldest first: how many of each day's items were ticked.
export function lastWeek(items: Item[], checks: Record<string, string[]>, today: Date) {
  const out: { key: string; day: number; done: number; total: number }[] = [];
  for (let back = 6; back >= 0; back--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    const list = itemsFor(items, weekday(d));
    const ticked = new Set(checks[dayKey(d)] ?? []);
    out.push({ key: dayKey(d), day: weekday(d), done: list.filter((i) => ticked.has(i.id)).length, total: list.length });
  }
  const total = out.reduce((a, x) => a + x.total, 0);
  const done = out.reduce((a, x) => a + x.done, 0);
  return { days: out, percent: total ? Math.round((done / total) * 100) : 0 };
}

// "sched|<item id>|<day>|start" -> "<item id>"
export const itemFromNotification = (id: string) => (id.startsWith('sched|') ? id.split('|')[1] ?? '' : '');
