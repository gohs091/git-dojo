import { hasMarkers } from '../sandbox.ts';
import { md, type ScenarioDef } from './types.ts';

const resolved = `const TAX_RATE = 0.1;

function withTax(price) {
  return Math.round(price * (1 + TAX_RATE));
}

module.exports = { withTax };
`;

export const pullConflict: ScenarioDef = {
  meta: {
    id: 'pull-conflict',
    title: 'pull 했더니 충돌',
    level: 2,
    tags: ['push', 'pull', 'conflict'],
    summary: 'push가 거절되어 pull을 받았는데, 동료와 같은 줄을 고쳐서 충돌이 납니다.',
    story: md(
      '세금 계산 결과에 소수점이 나오는 버그를 고치려고 `src/price.js`의 `withTax`에 `Math.round`를 넣고 `main`에 커밋했습니다.',
      '',
      '그런데 지수 님도 같은 줄을 고쳐서 먼저 push 했습니다. 세율 `1.1`을 `TAX_RATE` 상수로 빼는 리팩터링입니다.',
      '',
      '`git push`부터 시작해 보세요. 앞의 두 훈련(push 거절, merge conflict)을 합친 실전 상황입니다.',
    ),
    goal: '충돌을 해결해서 **반올림(`Math.round`)과 `TAX_RATE` 상수를 모두 반영한** 코드를 원격 `main`에 올리세요.',
    concepts: md(
      '### pull 중의 충돌',
      '`git pull`은 `fetch` + 합치기입니다. 합치는 과정에서 같은 줄을 서로 다르게 고친 것이 발견되면 merge conflict와 똑같이 멈춥니다.',
      '',
      '### merge 방식과 rebase 방식의 차이',
      '- `git pull --no-rebase` 로 충돌이 나면: 파일 수정 → `git add` → `git commit`',
      '- `git pull --rebase` 로 충돌이 나면: 파일 수정 → `git add` → `git rebase --continue`',
      '',
      '포기하고 pull 전으로 돌아가려면 각각 `git merge --abort`, `git rebase --abort` 입니다. 지금 어떤 상태인지는 `git status` 와 프롬프트의 `MERGING` / `REBASING` 표시로 알 수 있습니다.',
      '',
      '### "내 쪽"과 "상대 쪽"이 뒤바뀌는 함정',
      'merge에서는 `<<<<<<< HEAD` 쪽이 내 코드입니다. 하지만 **rebase에서는 반대**입니다. rebase는 동료 커밋 위에 내 커밋을 다시 올리는 작업이라 `HEAD` 쪽이 동료의 코드가 됩니다. 그래서 "위/아래"로 외우지 말고 내용을 읽고 판단해야 합니다.',
    ),
    hints: [
      '`git push` 가 거절되면 `git pull --no-rebase` 로 받아 보세요. `src/price.js` 에서 충돌이 납니다.',
      '에디터에서 `src/price.js` 를 여세요. 최종 코드는 `return Math.round(price * (1 + TAX_RATE));` 처럼 두 사람의 의도를 **한 줄에 합친** 형태여야 합니다. 맨 위의 `const TAX_RATE = 0.1;` 도 남아 있어야 합니다.',
      '저장 → `git add src/price.js` → `git commit -m "..."` → `git push` 순서입니다.',
    ],
    solution: [
      { cmd: 'git push', expectFail: true, why: '원격에 동료의 커밋이 있어서 거절됩니다.' },
      {
        cmd: 'git pull --no-rebase',
        expectFail: true,
        why: '동료의 커밋을 가져와 merge를 시도하지만, 같은 줄을 서로 다르게 고쳐서 `CONFLICT`로 멈춥니다.',
      },
      {
        edit: { file: 'src/price.js', content: resolved },
        why: '한쪽만 고르면 다른 사람의 작업이 사라집니다. 반올림과 `TAX_RATE` 를 한 줄에 합쳐서 새로 씁니다. 충돌 해결은 "선택"이 아니라 "편집"입니다.',
      },
      { cmd: 'git add src/price.js', why: '충돌을 해결했다고 표시합니다.' },
      { cmd: 'git commit -m "Merge origin/main: keep rounding and TAX_RATE"', why: 'merge를 마무리합니다.' },
      { cmd: 'git push', why: '이제 내 `main`이 원격의 모든 커밋을 포함하므로 push가 됩니다.' },
    ],
    wrapUp: md(
      '실무에서 가장 자주 만나는 조합입니다: **push 거절 → pull → 충돌 → 해결 → push**.',
      '',
      '- 충돌 해결의 답이 항상 "둘 중 하나"는 아닙니다. 이번처럼 **두 의도를 합쳐 새로 써야** 할 때가 많습니다.',
      '- 해결 후에는 push 전에 코드가 실제로 동작하는지(테스트, 실행) 확인하세요. 표시만 지우고 문법이 깨진 채 올리는 실수가 흔합니다.',
      '- 작은 단위로 자주 pull/push 할수록 충돌 범위가 줄어듭니다.',
    ),
  },

  setup(sb) {
    sb.state.mateSha = sb.mate.commit('Extract TAX_RATE constant', {
      'src/price.js': `const TAX_RATE = 0.1;

function withTax(price) {
  return price * (1 + TAX_RATE);
}

module.exports = { withTax };
`,
    });
    sb.mate.git('push');
    sb.me.commit('Round price after tax', {
      'src/price.js': `function withTax(price) {
  return Math.round(price * 1.1);
}

module.exports = { withTax };
`,
    });
  },

  checks: [
    {
      label: '동료의 커밋을 내 로컬로 가져왔다',
      test: (sb) => sb.isAncestor(sb.project, sb.state.mateSha, 'HEAD'),
    },
    {
      label: '원격 main의 price.js에 Math.round와 TAX_RATE가 모두 있다 (충돌 표시 없음)',
      test: (sb) => {
        const text = sb.show(sb.remote, 'main:src/price.js');
        return text.includes('Math.round') && /1 \+ TAX_RATE|TAX_RATE \+ 1/.test(text) && !hasMarkers(text);
      },
    },
    {
      label: '로컬 main과 원격 main이 같다',
      test: (sb) => sb.localRev('main') !== null && sb.localRev('main') === sb.remoteRev('main'),
    },
    {
      label: '진행 중인 merge/rebase 없이 작업 폴더가 깨끗하다',
      test: (sb) => sb.isClean(),
    },
  ],
};
