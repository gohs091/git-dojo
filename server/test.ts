// 모든 시나리오를 실제 git으로 검증한다:
//   1) 셋업 직후에는 미해결 상태인지
//   2) 해설의 단계를 그대로 실행하면 모든 목표가 달성되는지
//   3) 에러가 나야 하는 단계에서 실제로 에러가 나는지
import { scenarios } from './scenarios/index.ts';
import { Session } from './session.ts';

let failed = 0;

for (const def of scenarios) {
  const started = Date.now();
  const problems: string[] = [];
  const session = new Session(def);
  try {
    if (session.view().solved) problems.push('셋업 직후에 이미 해결된 상태');

    for (const step of def.meta.solution) {
      if (step.edit) {
        session.writeFile(step.edit.file, step.edit.content);
        continue;
      }
      const line = (step.run ?? step.cmd ?? '').replace(/\{\{(\w+)\}\}/g, (_, key) => session.sb.state[key]);
      const r = await session.exec(line);
      const shouldFail = step.expectFail === true;
      if ((r.code !== 0) !== shouldFail) {
        problems.push(`"${line}" → exit ${r.code} (${shouldFail ? '실패' : '성공'}를 기대)\n${r.out}`);
      }
    }

    const view = session.view();
    for (const c of view.checks) if (!c.done) problems.push(`목표 미달성: ${c.label}`);
  } catch (e) {
    problems.push(String((e as Error).stack));
  } finally {
    session.destroy();
  }

  const ms = Date.now() - started;
  if (problems.length) {
    failed++;
    console.log(`✗ ${def.meta.id} (${ms}ms)`);
    for (const p of problems) console.log(`    ${p.replace(/\n/g, '\n    ')}`);
  } else {
    console.log(`✓ ${def.meta.id} (${ms}ms)`);
  }
}

console.log(failed ? `\n${failed}개 시나리오 실패` : `\n${scenarios.length}개 시나리오 모두 통과`);
process.exit(failed ? 1 : 0);
