// End-to-end smoke test against a running Git Dojo server.
// Usage: node scripts/smoke.js [base-url]   (default http://127.0.0.1:4174)
// Waits for the server, starts a scenario, runs a real git command, and checks the answer.
const base = process.argv[2] ?? 'http://127.0.0.1:4174';

async function call(method, path, body) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${JSON.stringify(data)}`);
  return data;
}

async function waitForServer(timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      return await call('GET', '/api/scenarios?lang=en');
    } catch (e) {
      if (Date.now() > deadline) throw new Error(`server at ${base} did not respond: ${e.message}`);
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const scenarios = await waitForServer();
assert(Array.isArray(scenarios) && scenarios.length > 0, 'no scenarios');
console.log(`✓ ${scenarios.length} scenarios`);

const html = await (await fetch(`${base}/`)).text();
assert(html.includes('<div id="root">'), 'UI is not served');
console.log('✓ UI served');

const { sessionId, view } = await call('POST', '/api/start?lang=en', { scenarioId: 'merge-conflict', previous: null });
assert(view.checks.length > 0 && !view.solved, 'unexpected initial view');
console.log('✓ scenario started');

const r = await call('POST', '/api/exec?lang=en', { sessionId, line: 'git merge main' });
assert(r.output.includes('CONFLICT'), `expected a merge conflict, got:\n${r.output}`);
assert(r.view.state === 'MERGING', `expected MERGING, got ${r.view.state}`);
console.log('✓ real git ran (merge conflict reproduced)');

const ko = await call('GET', '/api/scenarios?lang=ko');
assert(ko[0].title !== scenarios[0].title, 'Korean titles are not localized');
console.log('✓ localized');

console.log('\nSmoke test passed');
