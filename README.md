<img src="assets/icon.png" alt="Mentor icon: a check mark inside a ring with a pointer on top" width="96" align="right">

# Mentor

[![CI](https://github.com/fas0ftware/mentor/actions/workflows/ci.yml/badge.svg)](https://github.com/fas0ftware/mentor/actions/workflows/ci.yml)
![Version](https://img.shields.io/badge/version-0.1.0-blue)
![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020)
![Platform](https://img.shields.io/badge/platform-Android-3DDC84)

**Your phone tells you what to do next.** Mentor is the Android app for the to-do list that
[Iris](https://github.com/fas0ftware/iris) keeps on your computer: the tasks your own tools find
("turn the firewall on: run this", "the backup is not working", "commit today to keep the streak")
with a button to tick them.

In the myth, Athena took the shape of Mentor, an old friend, to tell Telemachus what to do next.

## What it does

- **The list.** Open tasks, urgent first, each with what to do and the command (tap to copy),
  **Done**, **Snooze 1 day**, **1 week**. Snoozed, done and resolved tasks below.
- **Urgent tasks as notifications**, with **Done** and **Snooze** buttons that work with the app
  closed. A task that comes back after you ticked it is announced again (*still there*).
- **The morning plan** as a daily notification at the time Iris uses (`plan_at`, 08:30 by
  default), with the list as it was at the last sync.
- **Background sync** about every 15 minutes (Android decides the exact moment). Away from home
  it cannot reach the computer and keeps the last list.
- Turkish or English, following the phone's language. Light and dark.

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
- **Nothing else is contacted.** No accounts, no analytics, no cloud: the app talks to your Iris
  and to nothing else.

## Build

```bash
npm install
npm test && npm run typecheck && npm run lint
npx eas-cli@latest build -p android --profile preview   # an APK in the cloud (free Expo account)
```

Open the build link on the phone and install the APK ("Install unknown apps" may need allowing).
Expo Go works for trying the list, but the background sync and the notification buttons need the
installed APK.

## Project layout

```
index.ts                 defines the background tasks, then starts the app
src/App.tsx              pairing or the list
src/sync.ts              one sync: fetch, keep, announce new urgent tasks, refresh the plan
src/background.ts        periodic sync and the notification buttons (app closed)
src/notifications.ts     channels, task notifications, the daily plan
src/lib/                 pairing code, Iris client, task logic, strings, storage (tested)
src/screens/             the list, a task card, settings
tools/make_icons.py      draws the icons
tools/check_secrets.py   CI guard: no tokens or home addresses in the code
```

## Roadmap

- [ ] Reach Iris away from home (through ntfy's push or a tunnel you control)
- [ ] A widget with the top three tasks
- [ ] Pair by scanning a QR code on the Iris page

## License

[MIT](LICENSE)
