// Turkish when the phone is in Turkish, English otherwise.

const tr = {
  appTagline: 'Bugün ne yapmalısın',
  planTitle: (n: number) => `Bugünün işleri: ${n}`,
  andMore: (n: number) => `… ve ${n} iş daha`,
  todo: 'Yapılacak',
  stillThere: 'hâlâ duruyor',
  done: 'Yaptım',
  snoozeDay: '1 gün ertele',
  snoozeWeek: '1 hafta',
  copy: 'Kopyala',
  copied: 'Kopyalandı',
  why: 'Neden?',
  open: 'Aç',
  nothingOpen: 'Yapılacak iş yok. Araçların bir şey bulunca burada görünecek.',
  otherTitle: (n: number) => `Ertelenen, yapılan, kendiliğinden kapanan (${n})`,
  snoozedUntil: (when: string) => `ertelendi: ${when}`,
  doneLabel: 'yapıldı',
  goneLabel: 'kendiliğinden kapandı',
  updated: (when: string) => `son güncelleme ${when}`,
  offline: 'Bilgisayara ulaşılamıyor (evde misin?). Son liste gösteriliyor.',
  unauthorized: 'Token kabul edilmedi. Yeniden eşleştir (iris pair).',
  settings: 'Ayarlar',
  back: 'Geri',
  pairTitle: 'Bilgisayarla eşleştir',
  pairHelp:
    'Bilgisayarda `python3 -m iris pair` çalıştır ve çıkan kodu (http://…#…) buraya yapıştır. Token sadece bu telefonda saklanır.',
  pairPlaceholder: 'http://192.168.1.x:8090#…',
  pairButton: 'Eşleştir',
  pairing: 'Bağlanıyor…',
  pairedWith: (host: string) => `Eşleşti: ${host}`,
  unpair: 'Eşleştirmeyi kaldır',
  errMissingToken: 'Kodda # ve token yok. Kodun tamamını yapıştır.',
  errBadAddress: 'Adres http://… ile başlamalı.',
  errBadToken: 'Token geçersiz görünüyor.',
  errUnreachable: 'Bilgisayara ulaşılamadı. Aynı Wi-Fi’da mısın, Iris ağa açık mı?',
  notifications: 'Bildirimler',
  notifOff: 'Bildirim izni yok: ayarlardan aç.',
  allowNotif: 'Bildirimlere izin ver',
  planAt: (at: string) => `Sabah listesi her gün ${at}`,
  background: 'Telefon yaklaşık 15 dakikada bir, evdeyken listeyi kontrol eder; yeni acil iş olursa bildirir.',
  channelTasks: 'Acil işler',
  channelPlan: 'Sabah listesi',
  error: 'Hata',
};

export type Strings = typeof tr;

const en: Strings = {
  appTagline: 'What to do today',
  planTitle: (n) => `Today's plan: ${n}`,
  andMore: (n) => `… and ${n} more`,
  todo: 'To do',
  stillThere: 'still there',
  done: 'Done',
  snoozeDay: 'Snooze 1 day',
  snoozeWeek: '1 week',
  copy: 'Copy',
  copied: 'Copied',
  why: 'Why?',
  open: 'Open',
  nothingOpen: 'Nothing to do. Tasks appear here when your tools find something.',
  otherTitle: (n) => `Snoozed, done, resolved (${n})`,
  snoozedUntil: (when) => `snoozed until ${when}`,
  doneLabel: 'done',
  goneLabel: 'resolved by itself',
  updated: (when) => `updated ${when}`,
  offline: 'Cannot reach the computer (are you home?). Showing the last list.',
  unauthorized: 'The token was refused. Pair again (iris pair).',
  settings: 'Settings',
  back: 'Back',
  pairTitle: 'Pair with your computer',
  pairHelp:
    'On the computer run `python3 -m iris pair` and paste the code (http://…#…) here. The token is kept on this phone only.',
  pairPlaceholder: 'http://192.168.1.x:8090#…',
  pairButton: 'Pair',
  pairing: 'Connecting…',
  pairedWith: (host) => `Paired with ${host}`,
  unpair: 'Unpair',
  errMissingToken: 'The code has no # and token. Paste all of it.',
  errBadAddress: 'The address must start with http://',
  errBadToken: 'The token does not look right.',
  errUnreachable: 'Could not reach the computer. Same Wi-Fi? Is Iris open to the network?',
  notifications: 'Notifications',
  notifOff: 'Notifications are not allowed: turn them on in settings.',
  allowNotif: 'Allow notifications',
  planAt: (at) => `Morning plan every day at ${at}`,
  background: 'About every 15 minutes, when at home, the phone checks the list and tells you about new urgent tasks.',
  channelTasks: 'Urgent tasks',
  channelPlan: 'Morning plan',
  error: 'Error',
};

export function pick(locale: string | undefined): Strings {
  return (locale || '').toLowerCase().startsWith('tr') ? tr : en;
}

export function deviceStrings(): Strings {
  let locale = '';
  try {
    locale = Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    /* default English */
  }
  return pick(locale);
}
