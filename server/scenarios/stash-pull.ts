import { BASE, hasMarkers } from '../sandbox.ts';
import { md, type ScenarioDef } from './types.ts';

const mateCart = BASE.cart.replace(
  '  cart.items.push(item);',
  `  if (item.quantity <= 0) {
    throw new Error('quantity must be positive');
  }
  cart.items.push(item);`,
);

const myWip = BASE.cart.replace(
  'module.exports = { addItem, removeItem };',
  `function clearCart(cart) {
  cart.items = [];
  return cart;
}

module.exports = { addItem, removeItem, clearCart };`,
);

export const stashPull: ScenarioDef = {
  meta: {
    id: 'stash-pull',
    title: '작업 중인데 pull이 안 된다',
    level: 1,
    tags: ['pull', 'stash'],
    summary: '커밋하기엔 이른 수정이 있는데, pull이 "local changes would be overwritten" 으로 막힙니다.',
    story: md(
      '`src/cart.js`에 `clearCart` 함수를 만드는 중입니다. 아직 절반쯤이라 커밋하기는 애매합니다.',
      '',
      '그때 지수 님이 메신저로 말합니다. "방금 cart.js 수량 검증 추가해서 push 했어요. pull 받고 이어서 작업해 주세요!"',
      '',
      '`git pull`을 쳐 보세요.',
    ),
    goal: '작업 중이던 수정(`clearCart`)을 잃지 않고, 동료의 최신 커밋을 받아 오세요.',
    concepts: md(
      '### 왜 pull이 막힐까',
      'pull이 가져올 커밋이 `src/cart.js`를 바꾸는데, 내 작업 폴더의 `src/cart.js`에도 **커밋되지 않은 수정**이 있습니다. git이 파일을 새 버전으로 교체하면 내 수정이 사라지기 때문에, 아무것도 건드리지 않고 멈춥니다.',
      '',
      '### stash: 작업을 잠깐 서랍에 넣기',
      '- `git stash`: 커밋되지 않은 수정을 임시 보관함에 넣고, 작업 폴더를 마지막 커밋 상태로 되돌립니다.',
      '- `git stash pop`: 보관한 수정을 꺼내서 현재 코드 위에 다시 적용합니다.',
      '- `git stash list`: 보관함에 뭐가 있는지 봅니다.',
      '',
      '같은 파일이라도 서로 **다른 부분**을 고쳤다면 `pop` 할 때 git이 알아서 합쳐 줍니다. 같은 줄을 고쳤다면 충돌이 나고, merge conflict와 같은 방법으로 해결합니다.',
    ),
    hints: [
      '에러 메시지 마지막 줄을 읽어 보세요: `Please commit your changes or stash them before you merge.` 선택지는 "커밋" 아니면 "stash" 입니다.',
      '`git stash` 로 수정을 잠시 치운 뒤 `git status` 를 보면 작업 폴더가 깨끗해져 있습니다. 이제 pull이 됩니다.',
      '`git stash` → `git pull` → `git stash pop` 순서입니다.',
    ],
    solution: [
      {
        cmd: 'git pull',
        expectFail: true,
        why: '`error: Your local changes to the following files would be overwritten by merge: src/cart.js` 가 뜨고 중단됩니다. 내 수정을 보호하려고 git이 멈춘 것입니다.',
      },
      { cmd: 'git stash', why: '작업 중이던 수정을 임시 보관함에 넣습니다. 작업 폴더는 마지막 커밋 상태로 돌아갑니다.' },
      { cmd: 'git pull', why: '이제 덮어쓸 수정이 없으므로 동료의 커밋을 그대로 받아 옵니다 (fast-forward).' },
      {
        cmd: 'git stash pop',
        why: '보관했던 수정을 최신 코드 위에 다시 적용합니다. 동료는 `addItem`, 나는 파일 아래쪽을 고쳤기 때문에 충돌 없이 합쳐집니다.',
      },
    ],
    wrapUp: md(
      '**"would be overwritten" 은 git이 내 작업을 지키려고 멈춘 것**입니다. 이때 검색해서 나온 `git checkout .` 이나 `git reset --hard` 를 치면 작업 중이던 수정이 정말로 사라집니다. 커밋되지 않은 수정은 reflog로도 복구할 수 없습니다.',
      '',
      '- 잠깐 치워 둘 때는 `git stash`, 꺼낼 때는 `git stash pop`',
      '- 오래 둘 작업이라면 stash보다 **브랜치에 WIP 커밋**을 하는 편이 안전합니다.',
      '- `git stash pop` 에서 충돌이 나면 stash는 지워지지 않고 남아 있으니 안심하고 해결하면 됩니다.',
    ),
  },

  setup(sb) {
    sb.state.mateSha = sb.mate.commit('Validate item quantity in addItem', { 'src/cart.js': mateCart });
    sb.mate.git('push');
    sb.me.write('src/cart.js', myWip);
  },

  checks: [
    {
      label: '동료의 최신 커밋을 받아 왔다',
      test: (sb) => sb.isAncestor(sb.project, sb.state.mateSha, 'HEAD'),
    },
    {
      label: '작업 중이던 clearCart 수정이 살아 있다',
      test: (sb) => sb.readWork('src/cart.js').includes('clearCart'),
    },
    {
      label: 'cart.js에 동료의 수량 검증도 들어 있다 (충돌 표시 없음)',
      test: (sb) => {
        const text = sb.readWork('src/cart.js');
        return text.includes('quantity must be positive') && !hasMarkers(text);
      },
    },
  ],
};
