import { BASE } from '../sandbox.ts';
import { md, type ScenarioDef } from './types.ts';

const fix1 = BASE.cart.replace(
  '  cart.items = cart.items.filter((i) => i.id !== itemId);',
  `  if (!cart.items) return cart;
  cart.items = cart.items.filter((i) => i.id !== itemId);`,
);
const fix2 = fix1.replace(
  '  cart.items.push(item);',
  `  if (!cart.items) cart.items = [];
  cart.items.push(item);`,
);

export const detachedHead: ScenarioDef = {
  meta: {
    id: 'detached-head',
    title: 'detached HEAD에서 커밋했다',
    level: 3,
    tags: ['checkout', 'branch', 'merge'],
    summary: '옛 커밋을 구경하러 checkout 했다가 그 상태에서 커밋을 2개 해 버렸습니다.',
    story: md(
      '장바구니 버그의 원인을 찾으려고 예전 커밋을 `git checkout <해시>`로 열어 봤습니다. 거기서 원인을 발견했고, 내친김에 그 자리에서 수정해서 커밋을 2개 했습니다.',
      '',
      '그런데 프롬프트에 브랜치 이름 대신 `(a1b2c3d...)` 같은 해시가 보이고, `git status`는 `HEAD detached`라고 합니다.',
      '',
      '이 상태에서 그냥 `git switch main`으로 돌아가면 방금 만든 커밋 2개는 어떤 브랜치에도 속하지 않아 길을 잃게 됩니다. `git status`와 `git log --oneline --graph --all`로 상황을 확인하세요.',
    ),
    goal: '수정 커밋 2개를 브랜치로 안전하게 보관하고, 그 내용을 `main`에 반영하세요.',
    concepts: md(
      '### HEAD 란',
      '`HEAD` 는 "지금 내가 서 있는 곳"입니다. 보통은 **브랜치를 가리키고**(`HEAD -> main`), 커밋을 하면 그 브랜치가 새 커밋으로 따라 움직입니다.',
      '',
      '### detached HEAD',
      '브랜치가 아니라 **커밋을 직접** checkout 하면 HEAD가 브랜치에서 떨어진(detached) 상태가 됩니다. 구경만 할 때는 아무 문제가 없습니다.',
      '',
      '문제는 이 상태에서 커밋을 할 때입니다. 새 커밋을 가리키는 브랜치가 없기 때문에, 다른 브랜치로 이동하는 순간 그 커밋들로 돌아갈 이름이 사라집니다. git은 이런 커밋을 얼마 뒤 청소(gc)합니다.',
      '',
      '### 해결은 간단하다: 이름표 붙이기',
      '지금 위치에 브랜치를 만들면 됩니다. `git switch -c <이름>` 은 현재 커밋에 브랜치를 만들고 그 브랜치로 이동합니다. 그 순간 detached 상태가 끝납니다.',
    ),
    hints: [
      '떠나기 전에 지금 위치에 브랜치를 만드세요. `git switch -c fix/empty-cart` 를 하면 프롬프트에 브랜치 이름이 나타납니다.',
      '이제 수정 커밋들은 `fix/empty-cart` 브랜치에 속합니다. `git switch main` 으로 이동해도 안전합니다.',
      '`main` 에서 `git merge fix/empty-cart` 로 수정 내용을 합치세요.',
    ],
    solution: [
      { cmd: 'git status', why: '`HEAD detached from ...` 이라고 나옵니다. 브랜치가 아닌 커밋 위에 서 있다는 뜻입니다.' },
      {
        cmd: 'git switch -c fix/empty-cart',
        why: '현재 위치에 브랜치를 만들고 이동합니다. 수정 커밋 2개가 이 브랜치에 속하게 되어 더 이상 잃어버릴 위험이 없습니다.',
      },
      { cmd: 'git switch main', why: '이제 안심하고 main으로 이동합니다.' },
      {
        cmd: 'git merge fix/empty-cart',
        why: '수정 내용을 main에 합칩니다. 수정은 `src/cart.js` 에만 있고 main의 새 커밋은 다른 파일이라 충돌 없이 머지 커밋이 만들어집니다.',
      },
    ],
    wrapUp: md(
      '**detached HEAD는 고장이 아니라 "브랜치 없이 구경 중"인 상태**입니다. 거기서 커밋을 했다면 떠나기 전에 브랜치를 만들어 이름표를 붙이면 됩니다.',
      '',
      '- 이미 떠나 버렸다면? git이 떠날 때 `Warning: you are leaving 2 commits behind` 와 함께 해시를 알려 줍니다. 놓쳤더라도 `git reflog` 에서 찾아 `git branch <이름> <해시>` 로 살릴 수 있습니다.',
      '- 옛 커밋을 구경만 할 때는 `git switch --detach <해시>` 처럼 의도를 드러내는 명령이 실수를 줄여 줍니다.',
      '- 구경이 끝나면 `git switch -` 또는 `git switch main` 으로 돌아옵니다.',
    ),
  },

  setup(sb) {
    sb.me.git('checkout', 'HEAD~1');
    sb.me.commit('Fix removeItem crash on empty cart', { 'src/cart.js': fix1 });
    sb.state.fixSha = sb.me.commit('Fix addItem crash on empty cart', { 'src/cart.js': fix2 });
  },

  checks: [
    {
      label: '수정 커밋들이 브랜치에 안전하게 보관됐다',
      test: (sb) => sb.git(sb.project, ['branch', '--contains', sb.state.fixSha]).out.replace(/^\*? *\(.*\)\s*$/gm, '').trim() !== '',
    },
    {
      label: '수정 내용이 main에 반영됐다',
      test: (sb) => {
        const text = sb.show(sb.project, 'main:src/cart.js');
        return text.includes('if (!cart.items) return cart;') && text.includes('if (!cart.items) cart.items = [];');
      },
    },
    {
      label: 'HEAD가 브랜치를 가리킨다 (detached 아님)',
      test: (sb) => sb.currentBranch() !== null,
    },
  ],
};
