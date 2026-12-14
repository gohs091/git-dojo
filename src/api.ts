import { DEFAULT_LOCALE, type Locale } from '../shared/i18n.ts';
import type { ExecResult, ScenarioMeta, StartResult, View } from '../shared/types.ts';
import { MESSAGES } from './i18n.tsx';

/** Sent with every request so the server answers in the UI's language. */
let locale: Locale = DEFAULT_LOCALE;

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const full = `${url}${url.includes('?') ? '&' : '?'}lang=${locale}`;
  const res = await fetch(full, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const t = MESSAGES[locale].api;
  const data = await res.json().catch(() => ({ error: t.badResponse(res.status) }));
  if (!res.ok) throw new Error(data.error ?? t.failed(res.status));
  return data as T;
}

const q = encodeURIComponent;

export const api = {
  setLocale: (next: Locale) => {
    locale = next;
  },
  scenarios: () => call<ScenarioMeta[]>('GET', '/api/scenarios'),
  start: (scenarioId: string, previous: string | null) =>
    call<StartResult>('POST', '/api/start', { scenarioId, previous }),
  view: (sessionId: string) => call<{ view: View }>('GET', `/api/view?sessionId=${q(sessionId)}`),
  exec: (sessionId: string, line: string) => call<ExecResult>('POST', '/api/exec', { sessionId, line }),
  readFile: (sessionId: string, path: string) =>
    call<{ content: string }>('GET', `/api/file?sessionId=${q(sessionId)}&path=${q(path)}`),
  writeFile: (sessionId: string, path: string, content: string) =>
    call<{ view: View }>('PUT', '/api/file', { sessionId, path, content }),
};
