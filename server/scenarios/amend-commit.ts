import { BASE } from '../sandbox.ts';
import { md, type ScenarioDef } from './types.ts';

const shipping = `const config = require('./config');

function shippingFee(subtotal) {
  return subtotal >= config.freeShippingOver ? 0 : 3000;
}

module.exports = { shippingFee };
`;

const configWithShipping = BASE.config.replace(
  "  logLevel: 'info',\n",
  "  logLevel: 'info',\n  freeShippingOver: 50000,\n",
);

export const amendCommit: ScenarioDef = {
  id: 'amend-commit',
  level: 1,
  tags: ['commit', 'amend'],

  setup(sb) {
    sb.me.commit('Add shiping fee calculation', { 'src/shipping.js': shipping });
    // The config change was never staged, so it stayed out of the commit.
    sb.me.write('src/config.js', configWithShipping);
  },

  checks: [
    {
      test: (sb) =>
        sb.show(sb.project, 'HEAD:src/shipping.js').includes('shippingFee') &&
        sb.show(sb.project, 'HEAD:src/config.js').includes('freeShippingOver'),
    },
    {
      test: (sb) => {
        const subject = sb.git(sb.project, ['log', '-1', '--format=%s']).out.trim();
        return /shipping/i.test(subject) && !/shiping/i.test(subject);
      },
    },
    { test: (sb) => sb.localRev('HEAD~1') === sb.state.baseSha },
  ],

  solution: [
    { cmd: 'git status' },
    { cmd: 'git show --stat' },
    { cmd: 'git add src/config.js' },
    { cmd: 'git commit --amend -m "Add shipping fee calculation"' },
    { cmd: 'git log --oneline' },
  ],

  text: {
    en: {
      title: 'Forgot a file in your last commit',
      summary: 'You committed the shipping feature, then noticed a file was left out and the message has a typo. Nothing is pushed yet.',
      story: md(
        'You just committed the shipping fee feature. Then two things catch your eye:',
        '',
        '- `git status` still lists `src/config.js` as modified. You forgot to `git add` it.',
        '- The commit message says `Add shiping fee calculation`. That should be "shipping".',
        '',
        "Without the config change the commit is broken on its own: `shipping.js` reads `config.freeShippingOver`, which doesn't exist yet. Luckily, nothing has been pushed.",
        '',
        'Start with `git status` and `git show --stat`.',
      ),
      goal: 'Make the last commit contain both `src/shipping.js` and the `src/config.js` change, with the message spelled correctly. Keep it a single commit on top of `origin/main`: no extra "fix" commit.',
      concepts: md(
        "### Commits can't be edited, only replaced",
        "A commit's hash is computed from its files, its message, its parent and its author and date. Change any of them and you get a different commit. So Git never edits a commit in place.",
        '',
        "`git commit --amend` builds a **new** commit from the current staging area, gives it the same parent as the last commit, and moves your branch to it. The old commit isn't deleted. Nothing points at it anymore, but `git reflog` still remembers it.",
        '',
        '### What goes into the amended commit',
        '- Everything in the staging area, so `git add` the forgotten file first.',
        '- `-m "..."` sets a new message. `--no-edit` keeps the old one.',
        '',
        "### Only amend what you haven't pushed",
        'Because amend replaces the commit, a teammate who already has the old one now has different history from you, and a normal `git push` is rejected. Amend freely before you push. After pushing, add a new commit instead.',
      ),
      hints: [
        "You don't need a second \"fix\" commit. Git can redo the last commit for you.",
        'First stage the forgotten file with `git add src/config.js`. Then look up what `git commit --amend` does.',
        '`git commit --amend -m "Add shipping fee calculation"` adds the staged change to the last commit and fixes the message in one go.',
      ],
      steps: [
        '`src/config.js` is still under `Changes not staged for commit`: it never made it into the commit.',
        'Shows the last commit: the message has the typo, and only `src/shipping.js` changed.',
        'Stages the forgotten change, so the next commit will include it.',
        'Replaces the last commit with a new one that has both files and the corrected message.',
        'Still one commit on top of `origin/main`, but with a new hash: amend creates a new commit instead of editing the old one.',
      ],
      checks: [
        'The last commit has both shipping.js and the config change',
        'The commit message says "shipping" (typo fixed)',
        'Still exactly one commit on top of origin/main',
      ],
      wrapUp: md(
        "**`git commit --amend` is the undo button for your last commit**, as long as it hasn't been pushed.",
        '',
        '- Forgot a file: `git add <file>`, then `git commit --amend --no-edit`.',
        '- Only the message is wrong: `git commit --amend -m "new message"`.',
        '- An amended commit gets a new hash. If you had already pushed the old one, `git push` would be rejected, and forcing it rewrites history your team already has. Once pushed, prefer a follow-up commit.',
        '- Another route to the same result: `git reset --soft HEAD~1` undoes the commit but keeps its changes staged, so you can commit again.',
      ),
    },
    ko: {
      title: '마지막 커밋에 파일을 빠뜨렸다',
      summary: '배송비 기능을 커밋했는데, 파일 하나가 빠졌고 메시지에 오타도 있습니다. 아직 push 전입니다.',
      story: md(
        '방금 배송비 계산 기능을 커밋했습니다. 그런데 두 가지가 눈에 들어옵니다.',
        '',
        '- `git status` 에 `src/config.js` 가 아직 수정됨으로 나옵니다. `git add` 를 깜빡했습니다.',
        '- 커밋 메시지가 `Add shiping fee calculation` 입니다. shipping의 오타입니다.',
        '',
        '설정 변경이 빠지면 이 커밋만으로는 동작하지 않습니다. `shipping.js` 가 아직 없는 `config.freeShippingOver` 를 읽기 때문입니다. 다행히 아직 push는 하지 않았습니다.',
        '',
        '`git status` 와 `git show --stat` 으로 상황을 확인해 보세요.',
      ),
      goal: '마지막 커밋에 `src/shipping.js` 와 `src/config.js` 변경이 함께 들어 있고, 메시지 오타가 고쳐져 있어야 합니다. `origin/main` 위에 커밋 하나로 유지하세요. "수정" 커밋을 하나 더 만들면 안 됩니다.',
      concepts: md(
        '### 커밋은 고칠 수 없고, 바꿔 끼울 수만 있다',
        '커밋의 해시는 파일 내용, 메시지, 부모 커밋, 작성자와 날짜로 계산됩니다. 이 중 하나라도 바뀌면 다른 커밋이 됩니다. 그래서 git은 커밋을 제자리에서 수정하지 않습니다.',
        '',
        '`git commit --amend` 는 지금 staging area의 내용으로 **새** 커밋을 만들고, 부모는 마지막 커밋과 같게 한 뒤, 브랜치를 그 커밋으로 옮깁니다. 예전 커밋은 지워지지 않습니다. 가리키는 브랜치가 없어졌을 뿐이고, `git reflog` 에는 남아 있습니다.',
        '',
        '### amend 커밋에 들어가는 것',
        '- staging area에 있는 모든 것. 그래서 빠뜨린 파일을 먼저 `git add` 합니다.',
        '- `-m "..."` 은 새 메시지를 정하고, `--no-edit` 은 예전 메시지를 그대로 씁니다.',
        '',
        '### push 하지 않은 커밋만 amend 하기',
        'amend는 커밋을 바꿔 끼우기 때문에, 예전 커밋을 이미 받은 동료와 히스토리가 달라지고 일반 `git push` 는 거절됩니다. push 전에는 마음껏 amend 하세요. push 한 뒤에는 새 커밋을 추가하는 쪽이 안전합니다.',
      ),
      hints: [
        '"수정" 커밋을 하나 더 만들 필요가 없습니다. git이 마지막 커밋을 다시 만들어 줄 수 있습니다.',
        '먼저 `git add src/config.js` 로 빠뜨린 파일을 stage 하세요. 그다음 `git commit --amend` 가 무엇을 하는지 찾아보세요.',
        '`git commit --amend -m "Add shipping fee calculation"` 하나로 stage 한 변경을 마지막 커밋에 넣고 메시지도 고칩니다.',
      ],
      steps: [
        '`src/config.js` 가 `Changes not staged for commit` 아래에 있습니다. 커밋에 들어가지 않았다는 뜻입니다.',
        '마지막 커밋을 보여 줍니다. 메시지에 오타가 있고, 바뀐 파일은 `src/shipping.js` 하나뿐입니다.',
        '빠뜨린 변경을 stage 합니다. 다음 커밋에 함께 들어갑니다.',
        '마지막 커밋을 두 파일이 모두 들어 있고 메시지도 고친 새 커밋으로 바꿔 끼웁니다.',
        '여전히 `origin/main` 위에 커밋 하나지만 해시가 바뀌었습니다. amend는 예전 커밋을 고치는 게 아니라 새 커밋을 만듭니다.',
      ],
      checks: [
        '마지막 커밋에 shipping.js와 설정 변경이 함께 들어 있다',
        '커밋 메시지가 "shipping" 이다 (오타 수정)',
        'origin/main 위에 커밋이 정확히 하나다',
      ],
      wrapUp: md(
        '**`git commit --amend` 는 마지막 커밋의 되돌리기 버튼**입니다. 단, push 하기 전까지만.',
        '',
        '- 파일을 빠뜨렸다면: `git add <파일>` 후 `git commit --amend --no-edit`.',
        '- 메시지만 틀렸다면: `git commit --amend -m "새 메시지"`.',
        '- amend 한 커밋은 해시가 바뀝니다. 예전 커밋을 이미 push 했다면 `git push` 가 거절되고, 강제로 밀면 팀이 이미 받은 히스토리를 바꾸게 됩니다. push 한 뒤에는 후속 커밋을 추가하세요.',
        '- 같은 결과를 내는 다른 방법: `git reset --soft HEAD~1` 은 커밋만 취소하고 변경은 stage 된 채로 남겨 두므로, 다시 커밋하면 됩니다.',
      ),
    },
  },
};
