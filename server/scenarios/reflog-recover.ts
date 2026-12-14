import fs from 'node:fs';
import path from 'node:path';
import { md, type ScenarioDef } from './types.ts';

export const reflogRecover: ScenarioDef = {
  meta: {
    id: 'reflog-recover',
    title: 'reset --hard로 커밋이 날아갔다',
    level: 3,
    tags: ['reset', 'reflog'],
    summary: '검색해서 나온 명령어를 그대로 쳤더니 이틀 치 커밋이 사라졌습니다.',
    story: md(
      '위시리스트 기능을 커밋 3개로 나눠 만들었습니다 (모델, API, 테스트). 아직 push 전입니다.',
      '',
      '마지막 커밋 메시지에 오타가 있어서 고치는 법을 검색했고, 어느 블로그에 나온 `git reset --hard HEAD~2`를 뜻도 모른 채 그대로 붙여 넣었습니다.',
      '',
      '`git log --oneline`을 보니 커밋 2개가 통째로 사라졌고, `ls src`에도 API와 테스트 파일이 없습니다. 식은땀이 납니다.',
    ),
    goal: '사라진 커밋 2개(`Add wishlist API`, `Add wishlist testss`)를 되살려서 `main`을 reset 이전 상태로 돌려놓으세요.',
    concepts: md(
      '### 커밋은 쉽게 사라지지 않는다',
      '`git reset --hard` 는 브랜치 이름표를 과거 커밋으로 옮길 뿐, 커밋 자체를 바로 지우지 않습니다. 가리키는 이름이 없어져서 `git log` 에 안 보일 뿐이고, 커밋은 저장소 안에 (기본적으로 최소 몇 주간) 남아 있습니다.',
      '',
      '### reflog: HEAD의 이동 기록',
      '`git reflog` 는 HEAD가 지금까지 **어디를 거쳐 왔는지** 보여 주는 일지입니다. commit, reset, checkout, merge, rebase 등 HEAD가 움직인 모든 순간이 기록됩니다.',
      '',
      '```',
      'a1b2c3d HEAD@{0}: reset: moving to HEAD~2',
      'e4f5a6b HEAD@{1}: commit: Add wishlist testss',
      '```',
      '`HEAD@{1}` 은 "HEAD가 한 단계 전에 있던 곳"이라는 뜻입니다. 해시나 `HEAD@{n}` 을 알면 그 커밋으로 돌아갈 수 있습니다.',
      '',
      '### 단, 커밋한 것만',
      'reflog가 구해 주는 것은 **커밋된 적이 있는** 내용뿐입니다. 커밋하지 않은 수정을 `reset --hard` 로 날리면 복구할 방법이 없습니다.',
    ),
    hints: [
      '`git log` 에는 안 보여도 커밋은 아직 저장소에 있습니다. HEAD의 이동 기록을 보여 주는 `git reflog` 를 쳐 보세요.',
      'reflog에서 `reset: moving to HEAD~2` 바로 아래 줄(`HEAD@{1}`)이 reset 직전의 위치, 즉 `Add wishlist testss` 커밋입니다.',
      '`git reset --hard HEAD@{1}` (또는 그 줄의 해시)로 main을 reset 이전 커밋으로 다시 옮기세요.',
    ],
    solution: [
      { cmd: 'git log --oneline', why: '`Add wishlist API`, `Add wishlist testss` 커밋이 보이지 않습니다. main이 두 커밋 전으로 되감겼습니다.' },
      {
        cmd: 'git reflog',
        why: 'HEAD의 이동 기록입니다. 맨 위가 문제의 `reset: moving to HEAD~2`, 바로 아래 `HEAD@{1}` 이 reset 직전에 있던 `Add wishlist testss` 커밋입니다.',
      },
      {
        cmd: 'git reset --hard HEAD@{1}',
        why: 'main을 reset 직전 위치로 다시 옮깁니다. 이번에는 `reset --hard` 가 복구 도구로 쓰였습니다. 커밋 3개와 파일이 모두 돌아옵니다.',
      },
      { cmd: 'git log --oneline', why: '사라졌던 커밋 2개가 돌아왔는지 확인합니다.' },
    ],
    wrapUp: md(
      '**커밋만 해 두었다면 거의 항상 되살릴 수 있습니다.** "망했다" 싶을 때 가장 먼저 칠 명령은 `git reflog` 입니다.',
      '',
      '- 뜻을 모르는 명령, 특히 `--hard`, `--force`, `-D` 가 붙은 명령은 치기 전에 무슨 일을 하는지 확인하세요.',
      '- 위험한 작업 전에 `git branch backup` 으로 백업 이름표를 붙여 두면 마음이 편합니다.',
      '- 참고로 마지막 커밋 메시지만 고치려던 것이라면 정답은 `git commit --amend -m "새 메시지"` 였습니다.',
      '- 자주 커밋하세요. 커밋하지 않은 수정은 reflog도 구해 주지 못합니다.',
    ),
  },

  setup(sb) {
    sb.me.commit('Add wishlist model', {
      'src/wishlist.js': `function createWishlist(userId) {
  return { userId, items: [] };
}

module.exports = { createWishlist };
`,
    });
    sb.me.commit('Add wishlist API', {
      'src/wishlist-api.js': `const { createWishlist } = require('./wishlist');

function getWishlist(db, userId) {
  return db.wishlists[userId] || createWishlist(userId);
}

module.exports = { getWishlist };
`,
    });
    sb.state.lostSha = sb.me.commit('Add wishlist testss', {
      'src/wishlist.test.js': `const { createWishlist } = require('./wishlist');

const list = createWishlist(1);
console.assert(list.items.length === 0);
`,
    });
    sb.me.git('reset', '--hard', 'HEAD~2');
  },

  checks: [
    {
      label: '사라졌던 커밋들이 main에 돌아왔다',
      test: (sb) => sb.isAncestor(sb.project, sb.state.lostSha, 'main'),
    },
    {
      label: 'API와 테스트 파일이 작업 폴더에 돌아왔다',
      test: (sb) =>
        sb.currentBranch() === 'main' &&
        fs.existsSync(path.join(sb.project, 'src/wishlist-api.js')) &&
        fs.existsSync(path.join(sb.project, 'src/wishlist.test.js')),
    },
  ],
};
