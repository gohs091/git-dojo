import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { ExecResult, StartResult } from '../shared/types.ts';
import { BASE_DIR } from './sandbox.ts';
import { scenarios } from './scenarios/index.ts';
import { Session } from './session.ts';

const PORT = Number(process.env.PORT ?? 4174);
const DIST = path.join(import.meta.dirname, '..', 'dist');
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

const sessions = new Map<string, Session>();

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
};

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function send(res: http.ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function readBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => {
      raw += chunk;
      if (raw.length > 2_000_000) reject(new HttpError(413, '요청이 너무 큽니다.'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new HttpError(400, '잘못된 JSON 입니다.'));
      }
    });
    req.on('error', reject);
  });
}

function getSession(id: unknown): Session {
  const session = typeof id === 'string' ? sessions.get(id) : undefined;
  if (!session) throw new HttpError(404, '세션이 만료됐습니다. "처음부터 다시"를 눌러 주세요.');
  return session;
}

function str(value: unknown, name: string): string {
  if (typeof value !== 'string') throw new HttpError(400, `${name} 값이 필요합니다.`);
  return value;
}

async function api(req: http.IncomingMessage, res: http.ServerResponse, url: URL): Promise<void> {
  const route = `${req.method} ${url.pathname}`;

  if (route === 'GET /api/scenarios') {
    return send(res, 200, scenarios.map((s) => s.meta));
  }

  if (route === 'GET /api/file') {
    const session = getSession(url.searchParams.get('sessionId'));
    return send(res, 200, { content: session.readFile(url.searchParams.get('path') ?? '') });
  }

  if (req.method !== 'POST' && req.method !== 'PUT') throw new HttpError(404, 'Not found');
  if (!String(req.headers['content-type']).startsWith('application/json')) {
    throw new HttpError(415, 'application/json 만 받습니다.');
  }
  const body = await readBody(req);

  if (route === 'POST /api/start') {
    const def = scenarios.find((s) => s.meta.id === body.scenarioId);
    if (!def) throw new HttpError(404, '없는 시나리오입니다.');
    if (typeof body.previous === 'string') {
      sessions.get(body.previous)?.destroy();
      sessions.delete(body.previous);
    }
    const session = new Session(def);
    sessions.set(session.id, session);
    const result: StartResult = { sessionId: session.id, view: session.view() };
    return send(res, 200, result);
  }

  if (route === 'POST /api/exec') {
    const session = getSession(body.sessionId);
    const r = await session.exec(str(body.line, 'line'));
    const result: ExecResult = { output: r.out, clear: r.clear, openFile: r.openFile, view: session.view() };
    return send(res, 200, result);
  }

  if (route === 'PUT /api/file') {
    const session = getSession(body.sessionId);
    session.writeFile(str(body.path, 'path'), str(body.content, 'content'));
    return send(res, 200, { view: session.view() });
  }

  throw new HttpError(404, 'Not found');
}

function serveStatic(res: http.ServerResponse, pathname: string): void {
  let file = path.join(DIST, decodeURIComponent(pathname));
  if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    file = path.join(DIST, 'index.html');
  }
  if (!fs.existsSync(file)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('빌드된 화면이 없습니다. `npm run build` 후 다시 실행하거나, 개발 중에는 `npm run dev` 를 사용하세요.');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    // 이 서버는 로컬에서 git 을 실행하므로, 내 PC의 브라우저 화면에서 온 요청만 받는다.
    if (!LOCAL.test(req.headers.host ?? '')) throw new HttpError(403, 'Forbidden');
    const origin = req.headers.origin;
    if (origin && !LOCAL.test(new URL(origin).host)) throw new HttpError(403, 'Forbidden');

    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname.startsWith('/api/')) await api(req, res, url);
    else serveStatic(res, url.pathname);
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (status === 500) console.error(e);
    send(res, status, { error: (e as Error).message });
  }
});

function cleanup(): void {
  fs.rmSync(BASE_DIR, { recursive: true, force: true, maxRetries: 3 });
}

cleanup();
process.on('exit', cleanup);
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => process.exit(0));

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Git 도장 서버: http://localhost:${PORT}`);
});
