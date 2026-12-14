#!/usr/bin/env node
// Command-line entry point: `npx git-dojo`.
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const HELP = `Git Dojo ${pkg.version}: practice recovering from real-world Git accidents.

Usage: git-dojo [options]

Options:
  -p, --port <number>  Port to listen on (default: 4174, or $PORT)
      --host <address> Interface to listen on (default: 127.0.0.1, or $HOST).
                       Only change this inside a container.
      --no-open        Don't open the browser
  -v, --version        Print the version
  -h, --help           Print this help
`;

function fail(message) {
  console.error(`git-dojo: ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const options = {
    port: Number(process.env.PORT ?? 4174),
    host: process.env.HOST ?? '127.0.0.1',
    open: !process.env.CI,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const [name, inline] = arg.startsWith('--') && arg.includes('=') ? arg.split(/=(.*)/s) : [arg, undefined];
    const value = () => inline ?? argv[++i] ?? fail(`${name} needs a value`);
    switch (name) {
      case '-p':
      case '--port':
        options.port = Number(value());
        break;
      case '--host':
        options.host = value();
        break;
      case '--no-open':
        options.open = false;
        break;
      case '-v':
      case '--version':
        console.log(pkg.version);
        process.exit(0);
        break;
      case '-h':
      case '--help':
        console.log(HELP);
        process.exit(0);
        break;
      default:
        fail(`unknown option ${arg}\n\n${HELP}`);
    }
  }
  if (!Number.isInteger(options.port) || options.port < 0 || options.port > 65535) {
    fail(`invalid port: ${options.port}`);
  }
  return options;
}

function checkGit() {
  const r = spawnSync('git', ['--version'], { encoding: 'utf8', windowsHide: true });
  if (r.error || r.status !== 0) {
    fail('Git was not found on your PATH. Install it from https://git-scm.com/downloads and try again.');
  }
  return r.stdout.trim();
}

function openBrowser(url) {
  const [cmd, args] =
    process.platform === 'win32'
      ? ['cmd', ['/c', 'start', '', url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]];
  try {
    const child = spawn(cmd, args, { stdio: 'ignore', detached: true, windowsHide: true });
    child.on('error', () => {});
    child.unref();
  } catch {
    // The URL is printed anyway.
  }
}

const options = parseArgs(process.argv.slice(2));
const gitVersion = checkGit();

let app;
try {
  app = await import('../lib/server/app.js');
} catch (e) {
  if (e?.code === 'ERR_MODULE_NOT_FOUND') fail('the server is not built. Run `npm run build` first.');
  throw e;
}

let server;
try {
  server = await app.startServer({ port: options.port, host: options.host });
} catch (e) {
  if (e?.code === 'EADDRINUSE') fail(`port ${options.port} is already in use. Try --port ${options.port + 1}.`);
  throw e;
}

console.log(`\n  Git Dojo ${pkg.version}  (${gitVersion})\n\n  ➜  ${server.url}\n\n  Press Ctrl+C to stop.\n`);
if (!app.isLoopback(options.host)) {
  console.warn(`  Listening on ${options.host}. Only expose this port to your own machine.\n`);
}
if (options.open) openBrowser(server.url);

let closing = false;
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (closing) process.exit(1);
    closing = true;
    server.close().then(() => process.exit(0));
  });
}
