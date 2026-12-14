// Development entry point (`npm start`, `npm run dev`). The published CLI is bin/git-dojo.js.
import { isLoopback, startServer } from './app.ts';

const port = Number(process.env.PORT ?? 4174);
const host = process.env.HOST ?? '127.0.0.1';

for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => process.exit(0));

const server = await startServer({ port, host });
console.log(`Git Dojo server: ${server.url}`);
if (!isLoopback(host)) console.warn(`Listening on ${host}. Only expose this port to your own machine.`);
