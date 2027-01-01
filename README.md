<img src="assets/icon.png" alt="Mentor icon: a check mark inside a ring with a pointer on top" width="96" align="right">

# Mentor

[![CI](https://github.com/fas0ftware/mentor/actions/workflows/ci.yml/badge.svg)](https://github.com/fas0ftware/mentor/actions/workflows/ci.yml)
![Version](https://img.shields.io/badge/version-0.11.1-blue)
![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020)
![Platform](https://img.shields.io/badge/platform-Android-3DDC84)

**Your phone tells you what to do next.** Write your day once (07:00 get up, 09:00-12:00 deep
work, ...) and Mentor tells you when each part starts, every hour inside a long block, and shows
what you should be doing right now. Paired with [Iris](https://github.com/fas0ftware/iris) on
your computer, it also brings the to-do list your own tools fill ("turn the firewall on: run
this") with a button to tick each task.

In the myth, Athena took the shape of Mentor, an old friend, to tell Telemachus what to do next.

![Mentor in the dark theme: today, the schedule, tasks, settings](docs/screens-dark.png)

<details><summary>Light theme</summary>

![Mentor in the light theme](docs/screens-light.png)

</details>

The screenshots are a web build of the app with fictional tasks and the example schedule.

## What it does

**Hero (0.7)**: a small RPG on top of the plan. You start as a couch potato; what you study decides what you become.

| Day one: level 0 | Two months later (example) | A new class | 22 classes |
|---|---|---|---|
| <img src="docs/screens-hero.png" width="200" alt="Level 0: the couch potato, every stat at 0"> | <img src="docs/screens-hero-later.png" width="200" alt="Level 25 System Paladin: shield, staff, cape, crown, streak bonus and a missed day"> | <img src="docs/screens-levelup.png" width="200" alt="The NEW CLASS window"> | <img src="docs/screens-classes.png" width="200" alt="The class gallery"> |

The middle screenshots use made-up progress (two months of ticks and a sample level test) to show
where the road goes; the app itself starts everyone at level 0.

- **Six stats, D&D style**: STR (sport), DEX (Turkish, reading), CON (discipline: active days),
  INT (software), WIS (math), CHA (freelance), each with its modifier and a bar to the next point.
  They start at 0; a **level test**'s result ("STR 6, INT 3, …", Turkish names too) sets the
  starting values, and lessons add points on top (5 software lessons = INT +1, and so on).
  Since 0.8 the study plan can carry it (`@ Karakter: STR 2, DEX 13, …`): the phone takes it with the
  plan, and a retest in a newer plan replaces it, but never values you typed by hand.
- **A class from your stats, not a fixed pick**: the strongest stat decides (Code Acolyte for INT,
  Street Brawler for STR, Wandering Trader for CHA …); a second stat at least 75% as high makes a
  hybrid (CON + INT = Night Coder → Server Warden → System Paladin, INT + CHA = Gig Hunter → Digital
  Mercenary → Tech Baron, …); three even stats at 6+ make a Polymath. 6 pure + 15 hybrid classes +
  the Polymath, each with three tiers that come with the level (1–9, 10–24, 25+). Below 3 in every
  stat you stay a couch potato.
- **An avatar that shows it**: the body slims down with STR and CON (abs at the end), the clothes
  and the right-hand item follow the main stat (armour and a sword, a shield, a robe and a glowing
  staff, a quill and scroll, a book with Σ, a coin purse), the left hand holds the second stat's
  item, tier 2 brings the class's hat, tier 3 a cape and a gold circlet. Drawn from plain views:
  no images, no extra library.
- **XP and levels**: a ticked lesson gives its minutes (90 min = 90 XP), a ticked schedule part
  10 XP. Level 1 needs 100 XP, and each level 100 more than the last. **LEVEL UP!** and
  **NEW CLASS!** windows show once.
- **Streaks pay, and breaking one costs**: every day in a row adds 5% XP (up to +50% from day 11);
  a missed day takes 40 XP and two days of CON, and the avatar looks tired (dark rings, 💤) for
  three days. A streak of 7+ days makes it glow.
- **Garden days**: mark a day you cannot study and the streak skips it: no loss, no gain.
- The first tab opens with a strip (mini avatar, level, XP bar, streak) that leads to the Hero tab.

**Look (0.6):** the same cyber look as the computer tools: a night background, neon mint accent, amber for "now", monospace headings, sharp corners. Dark by default; Settings → Theme → Light still gives a light screen.

**Work, not clock times (0.11).** The first tab asks two things: what did you do, and for how long?
- Pick an area: software, security, maths, Turkish, sport, diet, job, other.
- Choose one of the plan's next lessons for it, or write your own words; enter **hours and minutes** or
  tap 15 min … 2 h. *I finished this topic* ticks the lesson and offers the next one. Nothing is "late":
  the next lesson waits until you get to it. Forgot yesterday? Switch to **Yesterday**.
- **Diet** has no hours: write the meal, say whether you kept to it, count water, mineral water and salt.
- **This week** adds up each area next to what the plan has for it. Logged minutes are the character's XP.
- No clock reminders wanted at all? A schedule with only a comment line (`// no clock`) turns off the
  timed ones, the 08:15 lesson note and the morning task plan too. The app syncs each time it opens (0.11.1). The timed day lives in the Schedule tab.

**A day that starts when you wake (0.10).** For irregular sleep: write `+1:30` instead of a clock time
and it means *an hour and a half after waking*.
- In the Schedule tab, tap **I'm up** and every reminder of the day is set from that moment; the times on the screen are
  real clock times. Forgot to tap? *Up 30 min ago*, or move the whole day 15 minutes at a time.
- **Nothing rings while you sleep.** Before waking and after the schedule's last line the app is quiet;
  the day's lessons and the open tasks are told after you tap. A silent note with an **I'm up** button
  waits on the lock screen half an hour after bedtime.
- **Past midnight it is still the same day** until you wake again: ticks, lessons and the streak count
  for the day you started. Awake again within ten hours is the same day, not a new one.
- The eating window can count from waking too (`omad +9:00-10:00`). Lines with a clock time still work
  in the same schedule, for appointments.

**Schedule: the day**
- **Now**, in large type: what you should be doing, until when, how much is left, a slim progress bar.
- **Next**: what comes after it and in how long.
- **The day** as a timeline; the current part is highlighted, past parts fade, tap one to tick it.
- **The last 7 days**: a small bar per day, how much of the schedule you ticked.

**Study** (0.5)
- A **dated study plan**: which lessons on which day ("Software 90 min · Terminal and bash (1/4)"),
  with the week's goals. Written on the computer by a planner script and set with `iris study plan.txt`
  (Iris 0.6, `GET /api/study`); the phone takes it at the next sync. Unpaired, paste it.
- **Tick each lesson**; what is left from earlier in the week is listed to catch up on.
- **A streak** of complete days, **progress per subject** (done, due so far, in all), tomorrow at a glance.
- **A morning note at 08:15** with the day's lessons, for the next 7 days (right after **I'm up** when the schedule counts from waking).

Plan format (one file, plain text):
```
# Hafta 1 · 2026-12-07 · Phase A
! A goal for this week
2026-12-07 Pzt
Yazılım 90 | Terminal and bash (1/4) | Yazilim/02-terminal.md
Spor 30 | Calisthenics, 3 rounds
```

**Schedule**
- Write or paste your program, add the example, or **load a text or JSON file**. Lines the app
  does not understand are listed, not silently dropped; a preview shows each day of the week.
- **Reminders** at the start of every part, optionally **every full hour** inside long blocks
  ("still on: hour 2 of 3") and 5, 10 or 15 minutes early. Each reminder has a **Done ✓** button
  that ticks that part of the day without opening the app. They repeat every week without the
  network; Android keeps them across restarts.

```text
Hafta içi                      Weekdays
07:00 Kalk, su iç              07:00 Get up, drink water
09:00-12:00 Derin çalışma      09:00-12:00 Deep work
12:00 Öğle yemeği              12:00 Lunch
Hafta sonu                     Weekend
10:00 Kahvaltı                 10:00 Breakfast
```

Counted from waking, in any mix with the above:
```text
Her gün                        Daily
+0:00 Kalk, su iç              +0:00 Get up, drink water
+0:30-2:00 Derin çalışma       +0:30-2:00 Deep work
+14:30 Ekranı bırak            +14:30 Screens off
+15:00 Yat                     +15:00 Bed
```

**Or write it on the computer.** With Iris 0.5+ and "take the schedule from the computer" on,
edit `~/.config/iris/schedule.txt` there (or run `iris schedule my-week.txt`); the phone takes the
file at its next sync when it changed, and sets the reminders again.

Day headers: `Pzt`…`Paz` or `Mon`…`Sun`, ranges (`Pzt-Cum`), lists (`Cmt, Paz`), `Her gün` /
`Daily`, `Hafta içi` / `Weekdays`, `Hafta sonu` / `Weekend`. JSON: a list of
`{"time": "09:00", "end": "12:00", "text": "...", "days": ["Pzt", "Sal"]}`.

**Tasks** (with Iris)
- Open tasks, urgent first, each with what to do and the command (tap to copy), **Done**,
  **Snooze 1 day**, **1 week**. Snoozed, done and resolved tasks below.
- **Urgent tasks as notifications**, with **Done** and **Snooze** buttons that work with the app
  closed. A task that comes back after you ticked it is announced again (*still there*).
- **The morning plan** as a daily notification at the time Iris uses (`plan_at`, 08:30 by
  default), with the list as it was at the last sync.
- **Background sync** about every 15 minutes (Android decides the exact moment). Away from home
  it cannot reach the computer and keeps the last list.

**Easy on the eyes.** No pure black or white: a soft charcoal or a warm cream background, warm
text, one calm accent (sage) and one warm one (amber) for "now". Text and accents keep at least
4.5:1 contrast in both themes. Turkish or English, following the phone's language; the theme
follows the system or is chosen in Settings.

A task closes by itself when the tool that sent it stops reporting the problem, so the list stays
honest without you cleaning it.

## Pairing

1. On the computer, with Iris 0.4 or newer:
   ```bash
   python -m iris pair
   ```
   It makes a token once (`~/.config/iris/token`, readable by you only) and prints a pairing code
   `http://<computer>:8090#<token>`, plus the two steps that let the phone in: `[server] host =
   "0.0.0.0"` in Iris's settings, and a firewall rule for the home network only.
2. Get the code to the phone (for example as a one-time note with
   [Charon](https://github.com/fas0ftware/charon): `charon send --text -`), paste it into Mentor,
   tap **Pair**. Mentor checks the address and token against Iris before keeping them.

## Security and privacy

- **The token lives on the phone only**, in the app's private storage, pasted at pairing time.
  There is no address or token anywhere in this repository; CI runs `tools/check_secrets.py`, which
  fails on anything that looks like a token or a private network address.
- **Home network only.** Iris answers the phone only with the token, and the firewall rule opens
  the port to the home network only. The connection is plain HTTP inside your Wi-Fi (Android's
  cleartext switch is on for this reason); on a network you do not trust, do not open the port.
  `iris pair --new` makes a new token and every paired phone has to pair again.
- **Your schedule and ticks stay on the phone.** The reminders are local notifications; the
  schedule part works without pairing and without any network.
- **Nothing else is contacted.** No accounts, no analytics, no cloud: the app talks to your Iris
  and to nothing else.

## Build

```bash
npm install
npm test && npm run typecheck && npm run lint
npx eas-cli@latest build -p android --profile preview   # an APK in the cloud (free Expo account)
```

Open the build link on the phone and install the APK ("Install unknown apps" may need allowing).
Expo Go works for trying the app, but the background sync and the notification buttons need the
installed APK.

## Project layout

```
index.ts                 defines the background tasks, then starts the app
src/App.tsx              tabs: Today, Hero, Study, Schedule, Tasks, Settings; the LEVEL UP window
src/lib/hero.ts          XP, levels, streak bonus and costs, garden days, stats, classes (tested)
src/screens/Avatar.tsx   the avatar: body, clothes, items and hats per class and tier, from views
src/lib/study.ts         parse a study plan, progress, streak, the morning note (tested)
src/lib/schedule.ts      parse a schedule, now/next, the weekly reminders (tested)
src/lib/work.ts          the work log: areas, typed hours, next lessons, week totals (tested)
src/screens/WorkScreen.tsx  the first tab: what you did and for how long
src/lib/wake.ts          a day counted from waking: which day it is, its clock times, quiet hours (tested)
src/day.ts               "I'm up", moving the day, setting every reminder again
src/sync.ts              one sync: fetch, keep, announce new urgent tasks, refresh the plan
src/background.ts        periodic sync and the notification buttons (app closed)
src/notifications.ts     channels, task notifications, the daily plan
src/lib/                 pairing code, Iris client, task logic, strings, storage (tested)
src/screens/             today, schedule editor, tasks, a task card, settings
tools/make_icons.py      draws the icons
tools/check_secrets.py   CI guard: no tokens or home addresses in the code
```

## Roadmap

- [x] A daily schedule with reminders at every part and every hour (0.2)
- [x] The schedule written on the computer, taken through Iris (0.3)
- [x] Tick from the reminder, the last 7 days (0.4)
- [x] A dated study plan with daily lessons, goals, progress and a streak (0.5)
- [x] Levels, a character sheet, classes from your stats with an avatar to match, streak bonus and costs, garden days (0.7)
- [x] The level test's result taken with the study plan (0.8)
- [x] A schedule counted from waking, for irregular sleep (0.10)
- [x] A work log: what you did and for how long, per area (0.11)
- [ ] Reach Iris away from home (through ntfy's push or a tunnel you control)
- [ ] A widget with the top three tasks
- [ ] Pair by scanning a QR code on the Iris page

## License

[MIT](LICENSE)
