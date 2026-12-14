import type { ExecResult, ScenarioMeta, StartResult, View } from '../shared/types.ts';

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({ error: `서버 응답 오류 (${res.status})` }));
  if (!res.ok) throw new Error(data.error ?? `요청 실패 (${res.status})`);
  return data as T;
}

export const api = {
  scenarios: () => call<ScenarioMeta[]>('GET', '/api/scenarios'),
  start: (scenarioId: string, previous: string | null) =>
    call<StartResult>('POST', '/api/start', { scenarioId, previous }),
  exec: (sessionId: string, line: string) => call<ExecResult>('POST', '/api/exec', { sessionId, line }),
  readFile: (sessionId: string, path: string) =>
    call<{ content: string }>(
      'GET',
      `/api/file?sessionId=${encodeURIComponent(sessionId)}&path=${encodeURIComponent(path)}`,
    ),
  writeFile: (sessionId: string, path: string, content: string) =>
    call<{ view: View }>('PUT', '/api/file', { sessionId, path, content }),
};
