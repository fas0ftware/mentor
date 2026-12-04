// A small client for Iris's task API (Iris 0.4+).
import type { Pairing } from './pairing';

export type Priority = 'min' | 'low' | 'default' | 'high' | 'urgent';
export type TaskState = 'open' | 'snoozed' | 'done' | 'gone';

export type Task = {
  key: string;
  source: string;
  item: string;
  title: string;
  action: string;
  command: string;
  why: string;
  link: string;
  priority: Priority;
  state: TaskState;
  first_seen: number;
  last_seen: number;
  updated: number;
  snooze_until: number;
  done_at: number;
  reopened: number;
};

export type Status = { version: string; plan_at?: string; task_lang?: string; tasks?: Record<string, number> };

export class IrisError extends Error {
  constructor(message: string, readonly status: number = 0) {
    super(message);
  }
}

type Fetch = typeof fetch;

export class IrisClient {
  constructor(private pairing: Pairing, private doFetch: Fetch = fetch, private timeoutMs = 8000) {}

  private async call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    let response: Response;
    try {
      response = await this.doFetch(this.pairing.base + path, {
        ...init,
        signal: controller.signal,
        headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${this.pairing.token}` },
      });
    } catch {
      throw new IrisError('unreachable');
    } finally {
      clearTimeout(timer);
    }
    if (response.status === 401) throw new IrisError('unauthorized', 401);
    if (!response.ok) throw new IrisError(`http-${response.status}`, response.status);
    return (await response.json()) as T;
  }

  status(): Promise<Status> {
    return this.call<Status>('/api/status');
  }

  // Iris 0.5+: the schedule written on the computer (~/.config/iris/schedule.txt).
  schedule(): Promise<{ text: string; updated: number }> {
    return this.call<{ text: string; updated: number }>('/api/schedule');
  }

  // Iris 0.6+: the dated study plan (~/.config/iris/study.txt, set with `iris study FILE`).
  study(): Promise<{ text: string; updated: number }> {
    return this.call<{ text: string; updated: number }>('/api/study');
  }

  tasks(state: 'open' | 'all' = 'all'): Promise<Task[]> {
    return this.call<Task[]>(`/api/tasks?state=${state}`);
  }

  async act(key: string, what: 'done' | 'snooze' | 'reopen', hours?: number): Promise<Task> {
    const r = await this.call<{ task: Task }>(`/api/task/${encodeURIComponent(key)}/${what}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(hours ? { hours } : {}),
    });
    return r.task;
  }
}
