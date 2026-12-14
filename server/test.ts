// Verifies every scenario with real git:
//   1) every translation has one explanation per solution step and one label per check,
//   2) goals are not met right after setup,
//   3) replaying the documented solution meets every goal, and
//   4) steps marked `expectFail` really fail.
//
// Usage: npm test                      (all scenarios)
//        npm test -- merge-conflict    (only the given scenario ids)
import { DEFAULT_LOCALE, LOCALES } from '../shared/i18n.ts';
import { scenarios } from './scenarios/index.ts';
import type { ScenarioDef } from './scenarios/types.ts';
import { Session } from './session.ts';

function textProblems(def: ScenarioDef): string[] {
  const problems: string[] = [];
  for (const locale of LOCALES) {
    const text = def.text[locale];
    if (!text) continue; // falls back to English
    const where = `[${locale}]`;
    if (text.steps.length !== def.solution.length) {
      problems.push(`${where} ${text.steps.length} step explanations for ${def.solution.length} solution steps`);
    }
    if (text.checks.length !== def.checks.length) {
      problems.push(`${where} ${text.checks.length} check labels for ${def.checks.length} checks`);
    }
    if (!text.hints.length) problems.push(`${where} no hints`);
    const strings = [text.title, text.summary, text.story, text.goal, text.concepts, text.wrapUp, ...text.hints, ...text.steps, ...text.checks];
    if (strings.some((s) => !s.trim())) problems.push(`${where} empty text`);
  }
  return problems;
}

const only = process.argv.slice(2);
const unknown = only.filter((id) => !scenarios.some((s) => s.id === id));
if (unknown.length) {
  console.error(`Unknown scenario id(s): ${unknown.join(', ')}`);
  process.exit(2);
}
const selected = only.length ? scenarios.filter((s) => only.includes(s.id)) : scenarios;

const ids = new Set<string>();
let failed = 0;

for (const def of selected) {
  const started = Date.now();
  const problems = textProblems(def);
  if (ids.has(def.id)) problems.push('duplicate scenario id');
  ids.add(def.id);

  const session = new Session(def, DEFAULT_LOCALE);
  try {
    if (session.view().solved) problems.push('already solved right after setup');

    for (const step of def.solution) {
      if (step.edit) {
        session.writeFile(step.edit.file, step.edit.content);
        continue;
      }
      const line = (step.run ?? step.cmd ?? '').replace(/\{\{(\w+)\}\}/g, (_, key) => session.sb.state[key]);
      const r = await session.exec(line);
      const shouldFail = step.expectFail === true;
      if ((r.code !== 0) !== shouldFail) {
        problems.push(`"${line}" → exit ${r.code} (expected ${shouldFail ? 'failure' : 'success'})\n${r.out}`);
      }
    }

    const view = session.view();
    for (const c of view.checks) if (!c.done) problems.push(`goal not met: ${c.label}`);
  } catch (e) {
    problems.push(String((e as Error).stack));
  } finally {
    session.destroy();
  }

  const ms = Date.now() - started;
  if (problems.length) {
    failed++;
    console.log(`✗ ${def.id} (${ms}ms)`);
    for (const p of problems) console.log(`    ${p.replace(/\n/g, '\n    ')}`);
  } else {
    console.log(`✓ ${def.id} (${ms}ms)`);
  }
}

console.log(failed ? `\n${failed} scenario(s) failed` : `\nAll ${selected.length} scenario(s) passed`);
process.exit(failed ? 1 : 0);
