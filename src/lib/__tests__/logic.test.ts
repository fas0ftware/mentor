import { IrisClient, IrisError, type Task } from '../iris';
import { pick } from '../i18n';
import { describe as describePairing, PairingError, parsePairing } from '../pairing';
import { markSeen, newUrgent, openTasks, parseClock, planText } from '../tasks';

const TOKEN = 'abcdefghijklmnopqrstuvwxyz012345';

function task(over: Partial<Task>): Task {
  return {
    key: 'olympos:x', source: 'olympos', item: 'x', title: 'X', action: '', command: '', why: '', link: '',
    priority: 'default', state: 'open', first_seen: 1, last_seen: 1, updated: 1, snooze_until: 0, done_at: 0,
    reopened: 0, ...over,
  };
}

describe('pairing code', () => {
  it('reads address and token', () => {
    expect(parsePairing(`  http://192.0.2.5:8090#${TOKEN}\n`)).toEqual({ base: 'http://192.0.2.5:8090', token: TOKEN });
    expect(describePairing(parsePairing(`https://iris.example#${TOKEN}`))).toBe('iris.example');
  });
  it('refuses broken codes', () => {
    for (const bad of ['http://192.0.2.5:8090', `ftp://x#${TOKEN}`, 'http://x#short', `notaurl#${TOKEN}`,
      `http://user:pw@x#${TOKEN}`, `javascript:alert(1)#${TOKEN}`]) {
      expect(() => parsePairing(bad)).toThrow(PairingError);
    }
  });
});

describe('tasks', () => {
  const list = [
    task({ key: 'a', priority: 'low', first_seen: 1 }),
    task({ key: 'b', priority: 'urgent', first_seen: 5 }),
    task({ key: 'c', priority: 'high', first_seen: 2 }),
    task({ key: 'd', priority: 'high', state: 'snoozed' }),
    task({ key: 'e', priority: 'default', state: 'gone' }),
  ];

  it('orders open tasks, urgent first', () => {
    expect(openTasks(list).map((t) => t.key)).toEqual(['b', 'c', 'a']);
  });

  it('announces an urgent task once, and again when it comes back', () => {
    const fresh = newUrgent(list, {});
    expect(fresh.map((t) => t.key)).toEqual(['b', 'c']);
    let seen = markSeen({}, fresh, list);
    expect(newUrgent(list, seen)).toEqual([]);
    const back = list.map((t) => (t.key === 'c' ? { ...t, reopened: 1 } : t));
    expect(newUrgent(back, seen).map((t) => t.key)).toEqual(['c']);
    // closed tasks are forgotten, so a new problem with the same id is announced again
    seen = markSeen(seen, [], list.filter((t) => t.key !== 'b'));
    expect(seen.b).toBeUndefined();
  });

  it('writes the morning plan in the phone language', () => {
    const p = planText(list, pick('tr-TR'));
    expect(p?.title).toBe('Bugünün işleri: 3');
    expect(p?.body.split('\n')[0]).toBe('1. ! X');
    expect(planText([], pick('en'))).toBeNull();
    const many = Array.from({ length: 9 }, (_, i) => task({ key: `k${i}` }));
    expect(planText(many, pick('en'))?.body).toContain('… and 3 more');
  });

  it('reads the plan time', () => {
    expect(parseClock('08:30')).toEqual({ hour: 8, minute: 30 });
    expect(parseClock('')).toBeNull();
    expect(parseClock('25:00')).toBeNull();
  });
});

describe('Iris client', () => {
  const pairing = { base: 'http://192.0.2.5:8090', token: TOKEN };

  it('sends the token and reads tasks', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fake = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify([task({})]), { status: 200 });
    }) as unknown as typeof fetch;
    const tasks = await new IrisClient(pairing, fake).tasks();
    expect(tasks).toHaveLength(1);
    expect(calls[0].url).toBe('http://192.0.2.5:8090/api/tasks?state=all');
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
  });

  it('posts actions with an encoded key', async () => {
    let seen = '';
    let body = '';
    const fake = (async (url: string, init: RequestInit) => {
      seen = url;
      body = String(init.body);
      return new Response(JSON.stringify({ ok: true, task: task({ state: 'snoozed' }) }), { status: 200 });
    }) as unknown as typeof fetch;
    const t = await new IrisClient(pairing, fake).act('olympos:aegis:firewall', 'snooze', 24);
    expect(seen).toBe('http://192.0.2.5:8090/api/task/olympos%3Aaegis%3Afirewall/snooze');
    expect(JSON.parse(body)).toEqual({ hours: 24 });
    expect(t.state).toBe('snoozed');
  });

  it('tells a refused token from an unreachable computer', async () => {
    const refused = (async () => new Response('{}', { status: 401 })) as unknown as typeof fetch;
    await expect(new IrisClient(pairing, refused).status()).rejects.toMatchObject({ message: 'unauthorized', status: 401 });
    const down = (async () => {
      throw new TypeError('Network request failed');
    }) as unknown as typeof fetch;
    await expect(new IrisClient(pairing, down).status()).rejects.toBeInstanceOf(IrisError);
  });
});
