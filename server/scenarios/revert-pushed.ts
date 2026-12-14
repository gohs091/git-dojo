import { BASE } from '../sandbox.ts';
import { md, type ScenarioDef } from './types.ts';

export const revertPushed: ScenarioDef = {
  meta: {
    id: 'revert-pushed',
    title: '이미 push한 커밋 되돌리기',
    level: 2,
    tags: ['revert', 'reset', 'push'],
    summary: '내가 push한 커밋에 버그가 있습니다. 그 위에는 이미 동료의 커밋이 쌓였습니다.',
    story: md(
      '어제 내가 push한 커밋 `Update discount rate`에 버그가 있었습니다. 할인율을 `0.1`(10%)이 아니라 `10`으로 적어서 모든 상품 가격이 음수가 되고 있습니다.',
      '',
      '문제는 그 커밋 위에 지수 님이 이미 `Add order module` 커밋을 올렸다는 것입니다. 그리고 우리 팀 원격 저장소의 `main`은 보호되어 있어서 강제 push(`--force`)가 막혀 있습니다.',
      '',
      '`git log --oneline`으로 히스토리를 먼저 확인하세요.',
    ),
    goal: '히스토리를 지우거나 고쳐 쓰지 않고, 잘못된 변경만 취소해서 원격 `main`의 할인율을 `0.1`로 되돌리세요.',
    concepts: md(
      '### reset 과 revert 의 차이',
      '- `git reset`: 브랜치를 과거로 **되감아서** 커밋을 히스토리에서 없앱니다. 히스토리를 고쳐 쓰는 방식입니다.',
      '- `git revert <커밋>`: 그 커밋의 변경을 **정반대로 적용하는 새 커밋**을 만듭니다. 히스토리는 그대로 두고 앞으로 나아갑니다.',
      '',
      '### 공유된 히스토리는 고쳐 쓰지 않는다',
      '이미 push해서 다른 사람이 받아 간 커밋을 reset으로 없애면, 동료들의 저장소와 히스토리가 어긋납니다. 올리려면 `--force` 가 필요하고, 그러면 그 위에 쌓인 동료의 커밋까지 날아갑니다.',
      '',
      '그래서 규칙은 간단합니다.',
      '- **아직 push 안 한 내 커밋** → `reset`, `commit --amend` 등으로 자유롭게 고쳐도 됩니다.',
      '- **이미 push한 커밋** → `revert` 로 되돌립니다.',
      '',
      'revert는 중간에 있는 커밋 하나만 골라서 취소할 수 있습니다. 그 뒤의 커밋들은 건드리지 않습니다.',
    ),
    hints: [
      '`git reset --hard` 로 되감은 뒤 push 하면 거절되고, `--force` 도 원격에서 막혀 있습니다. 히스토리를 지우지 않고 "취소하는 커밋"을 새로 만드는 명령이 필요합니다.',
      '`git log --oneline` 에서 `Update discount rate` 커밋의 해시(앞 7자리)를 찾으세요.',
      '`git revert <해시>` 를 실행하면 취소 커밋이 만들어집니다. `cat src/discount.js` 로 확인한 뒤 `git push` 하세요.',
    ],
    solution: [
      { cmd: 'git log --oneline', why: '`Update discount rate` 커밋의 해시를 찾습니다. 그 위에 동료의 `Add order module` 이 있는 것도 확인합니다.' },
      {
        cmd: 'git revert <Update discount rate 커밋의 해시>',
        run: 'git revert {{badSha}}',
        why: '그 커밋의 변경(0.1 → 10)을 거꾸로 적용하는(10 → 0.1) 새 커밋 `Revert "Update discount rate"` 이 만들어집니다. 동료의 커밋은 그대로입니다.',
      },
      { cmd: 'cat src/discount.js', why: '`RATE = 0.1` 로 돌아왔는지 확인합니다.' },
      { cmd: 'git push', why: '새 커밋이 하나 추가된 것뿐이므로(fast-forward) 강제 push 없이 평범하게 올라갑니다.' },
    ],
    wrapUp: md(
      '**push 전에는 reset, push 후에는 revert.** 이 한 줄이 협업에서 가장 중요한 git 규칙 중 하나입니다.',
      '',
      '- revert는 "실수했다"는 기록이 남지만, 그게 정상입니다. 히스토리가 정직할수록 팀이 안전합니다.',
      '- `git push --force` 는 동료의 커밋을 지울 수 있어서 공유 브랜치에서는 쓰지 않습니다. 그래서 많은 팀이 `main` 을 보호 브랜치로 설정합니다.',
      '- revert한 커밋을 나중에 다시 살리고 싶다면 "revert 커밋을 다시 revert" 하면 됩니다.',
    ),
  },

  setup(sb) {
    sb.state.badSha = sb.me.commit('Update discount rate', {
      'src/discount.js': BASE.discount.replace('const RATE = 0.1;', 'const RATE = 10;'),
    });
    sb.me.git('push');

    sb.mate.git('pull');
    sb.state.mateSha = sb.mate.commit('Add order module', {
      'src/order.js': `const { applyDiscount } = require('./discount');

function createOrder(items) {
  const total = items.reduce((sum, i) => sum + applyDiscount(i.price), 0);
  return { items, total };
}

module.exports = { createOrder };
`,
    });
    sb.mate.git('push');
    sb.me.git('pull');

    // 보호된 main 브랜치 흉내: 강제 push(히스토리 고쳐 쓰기) 거부
    sb.must(sb.remote, ['config', 'receive.denyNonFastForwards', 'true']);
  },

  checks: [
    {
      label: '원격 main의 할인율이 0.1로 돌아왔다',
      test: (sb) => sb.show(sb.remote, 'main:src/discount.js').includes('const RATE = 0.1;'),
    },
    {
      label: '원격 히스토리가 그대로 보존됐다 (기존 커밋들이 남아 있음)',
      test: (sb) =>
        sb.isAncestor(sb.remote, sb.state.badSha, 'main') && sb.isAncestor(sb.remote, sb.state.mateSha, 'main'),
    },
    {
      label: '로컬 main과 원격 main이 같다',
      test: (sb) => sb.localRev('main') !== null && sb.localRev('main') === sb.remoteRev('main'),
    },
  ],
};
