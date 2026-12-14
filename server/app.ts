import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { toLocale } from '../shared/i18n.ts';
import type { ExecResult, StartResult } from '../shared/types.ts';
import { messages, type ServerMessages } from './messages.ts';
import { BASE_DIR } from './sandbox.ts';
import { scenarios } from './scenarios/index.ts';
import { localizeMeta } from './scenarios/types.ts';
import { Session } from './session.ts';

/** The package root: the nearest folder with a package.json. Works from source (server/) and compiled (lib/server/). */
function packageRoot(start: string): string {
  for (let dir = start; ; ) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir;
    const up = path.dirname(dir);
    if (up === dir) return start;
    dir = up;
  }
}

const DIST = path.join(packageRoot(import.meta.dirname), 'dist');
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
const LOOPBACK = new Set(['127.0.0.1', 'localhost', '::1']);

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

function readBody(req: http.IncomingMessage, t: ServerMessages): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => {
      raw += chunk;
      if (raw.length > 2_000_000) reject(new HttpError(413, t.http.requestTooLarge));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new HttpError(400, t.http.invalidJson));
      }
    });
    req.on('error', reject);
  });
}

async function api(req: http.IncomingMessage, res: http.ServerResponse, url: URL): Promise<void> {
  const route = `${req.method} ${url.pathname}`;
  // Every request names the UI language, so messages and goal labels follow a language switch.
  const locale = toLocale(url.searchParams.get('lang'));
  const t = messages(locale);

  const getSession = (id: unknown): Session => {
    const session = typeof id === 'string' ? sessions.get(id) : undefined;
    if (!session) throw new HttpError(404, t.http.sessionExpired);
    session.locale = locale;
    return session;
  };
  const str = (value: unknown, name: string): string => {
    if (typeof value !== 'string') throw new HttpError(400, t.http.missingValue(name));
    return value;
  };

  if (route === 'GET /api/scenarios') {
    return send(res, 200, scenarios.map((s) => localizeMeta(s, locale)));
  }

  if (route === 'GET /api/view') {
    const session = getSession(url.searchParams.get('sessionId'));
    return send(res, 200, { view: session.view() });
  }

  if (route === 'GET /api/file') {
    const session = getSession(url.searchParams.get('sessionId'));
    return send(res, 200, { content: session.readFile(url.searchParams.get('path') ?? '') });
  }

  if (req.method !== 'POST' && req.method !== 'PUT') throw new HttpError(404, 'Not found');
  if (!String(req.headers['content-type']).startsWith('application/json')) {
    throw new HttpError(415, t.http.jsonOnly);
  }
  const body = await readBody(req, t);

  if (route === 'POST /api/start') {
    const def = scenarios.find((s) => s.id === body.scenarioId);
    if (!def) throw new HttpError(404, t.http.unknownScenario);
    if (typeof body.previous === 'string') {
      sessions.get(body.previous)?.destroy();
      sessions.delete(body.previous);
    }
    const session = new Session(def, locale);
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
    res.end(messages('en').http.noBuild);
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}

/** Removes every sandbox this process created. */
function cleanup(): void {
  fs.rmSync(BASE_DIR, { recursive: true, force: true, maxRetries: 3 });
}

export function isLoopback(host: string): boolean {
  return LOOPBACK.has(host);
}

export interface ServerOptions {
  port: number;
  /** Interface to listen on. Keep the default (127.0.0.1) unless running inside a container. */
  host: string;
}

export interface RunningServer {
  url: string;
  close(): Promise<void>;
}

/** Starts the dojo server. Resolves once it is listening; rejects if the port is taken. */
export function startServer({ port, host }: ServerOptions): Promise<RunningServer> {
  const server = http.createServer(async (req, res) => {
    try {
      // This server runs git on the local machine, so it only accepts requests from a browser on this machine.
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

  cleanup();
  process.once('exit', cleanup);

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.off('error', reject);
      const address = server.address();
      const actualPort = typeof address === 'object' && address ? address.port : port;
      resolve({
        url: `http://localhost:${actualPort}`,
        close: () =>
          new Promise((done) => {
            for (const session of sessions.values()) session.destroy();
            sessions.clear();
            server.close(() => done());
            server.closeAllConnections();
          }),
      });
    });
  });
}
