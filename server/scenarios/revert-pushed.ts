import { BASE } from '../sandbox.ts';
import { md, type ScenarioDef } from './types.ts';

export const revertPushed: ScenarioDef = {
  id: 'revert-pushed',
  level: 2,
  tags: ['revert', 'reset', 'push'],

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

    // Simulate a protected main branch: reject force pushes (history rewrites)
    sb.must(sb.remote, ['config', 'receive.denyNonFastForwards', 'true']);
  },

  checks: [
    { test: (sb) => sb.show(sb.remote, 'main:src/discount.js').includes('const RATE = 0.1;') },
    {
      test: (sb) =>
        sb.isAncestor(sb.remote, sb.state.badSha, 'main') && sb.isAncestor(sb.remote, sb.state.mateSha, 'main'),
    },
    { test: (sb) => sb.localRev('main') !== null && sb.localRev('main') === sb.remoteRev('main') },
  ],

  solution: [
    { cmd: 'git log --oneline' },
    { cmd: 'git revert <hash>', run: 'git revert {{badSha}}' },
    { cmd: 'cat src/discount.js' },
    { cmd: 'git push' },
  ],

  text: {
    en: {
      title: 'Undoing a commit you already pushed',
      summary: "A commit you pushed has a bug, and your teammate's commit is already on top of it.",
      story: md(
        'Yesterday you pushed a commit, `Update discount rate`, and it has a bug. You wrote the discount rate as `10` instead of `0.1` (10%), so every product price is coming out negative.',
        '',
        "The catch: Jisoo has already pushed an `Add order module` commit on top of it. And your team's remote protects `main`, so force pushes (`--force`) are blocked.",
        '',
        'Start by checking the history with `git log --oneline`.',
      ),
      goal: 'Without deleting or rewriting any history, undo just the bad change so the discount rate on remote `main` is back to `0.1`.',
      concepts: md(
        '### reset vs. revert',
        '- `git reset`: **rewinds** the branch into the past, removing commits from history. It rewrites history.',
        "- `git revert <commit>`: creates a **new commit that applies the exact opposite** of that commit's changes. History stays as it is, and you keep moving forward.",
        '',
        "### Don't rewrite shared history",
        "If you reset away a commit that you've already pushed and others have pulled, your history no longer matches your teammates' repositories. Pushing it would take `--force`, and that would also wipe out your teammates' commits on top of it.",
        '',
        'So the rule is simple:',
        "- **Your commits that aren't pushed yet** → fix them however you like with `reset`, `commit --amend` and so on.",
        '- **Commits you already pushed** → undo them with `revert`.',
        '',
        'revert lets you pick out a single commit in the middle and undo just that one. The commits after it are left untouched.',
      ),
      hints: [
        'If you rewind with `git reset --hard` and then push, the push is rejected, and `--force` is blocked on the remote too. You need a command that creates a new "undo commit" without deleting any history.',
        'In `git log --oneline`, find the hash (the first 7 characters) of the `Update discount rate` commit.',
        'Run `git revert <hash>` to create the undo commit. Check it with `cat src/discount.js`, then `git push`.',
      ],
      steps: [
        "Find the hash of the `Update discount rate` commit. Also notice your teammate's `Add order module` sitting on top of it.",
        "Creates a new commit, `Revert \"Update discount rate\"`, that applies that commit's change (0.1 → 10) in reverse (10 → 0.1). Your teammate's commit stays as it is.",
        "Check that it's back to `RATE = 0.1`.",
        'You only added one new commit (a fast-forward), so a normal push goes through without forcing anything.',
      ],
      checks: [
        'The discount rate on remote main is back to 0.1',
        'Remote history is preserved (the existing commits are still there)',
        'Local main matches remote main',
      ],
      wrapUp: md(
        '**Before you push, reset. After you push, revert.** That one line is one of the most important git rules for working on a team.',
        '',
        '- A revert leaves a record that says "I made a mistake," and that\'s normal. The more honest your history, the safer your team.',
        "- `git push --force` can erase your teammates' commits, so don't use it on shared branches. That's why many teams make `main` a protected branch.",
        '- If you later want a reverted commit back, just "revert the revert commit."',
      ),
    },
    ko: {
      title: '이미 push한 커밋 되돌리기',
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
      steps: [
        '`Update discount rate` 커밋의 해시를 찾습니다. 그 위에 동료의 `Add order module` 이 있는 것도 확인합니다.',
        '그 커밋의 변경(0.1 → 10)을 거꾸로 적용하는(10 → 0.1) 새 커밋 `Revert "Update discount rate"` 이 만들어집니다. 동료의 커밋은 그대로입니다.',
        '`RATE = 0.1` 로 돌아왔는지 확인합니다.',
        '새 커밋이 하나 추가된 것뿐이므로(fast-forward) 강제 push 없이 평범하게 올라갑니다.',
      ],
      checks: [
        '원격 main의 할인율이 0.1로 돌아왔다',
        '원격 히스토리가 그대로 보존됐다 (기존 커밋들이 남아 있음)',
        '로컬 main과 원격 main이 같다',
      ],
      wrapUp: md(
        '**push 전에는 reset, push 후에는 revert.** 이 한 줄이 협업에서 가장 중요한 git 규칙 중 하나입니다.',
        '',
        '- revert는 "실수했다"는 기록이 남지만, 그게 정상입니다. 히스토리가 정직할수록 팀이 안전합니다.',
        '- `git push --force` 는 동료의 커밋을 지울 수 있어서 공유 브랜치에서는 쓰지 않습니다. 그래서 많은 팀이 `main` 을 보호 브랜치로 설정합니다.',
        '- revert한 커밋을 나중에 다시 살리고 싶다면 "revert 커밋을 다시 revert" 하면 됩니다.',
      ),
    },
  },
};
