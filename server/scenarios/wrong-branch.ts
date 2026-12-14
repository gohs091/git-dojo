import { md, type ScenarioDef } from './types.ts';

export const wrongBranch: ScenarioDef = {
  meta: {
    id: 'wrong-branch',
    title: 'main에 커밋해 버렸다',
    level: 2,
    tags: ['branch', 'reset'],
    summary: '브랜치를 만드는 걸 깜빡하고 main에 바로 커밋 2개를 했습니다. 아직 push 전입니다.',
    story: md(
      '쿠폰 기능을 신나게 만들어서 커밋을 2개 했습니다. 그런데 `git status`를 보니... `On branch main`.',
      '',
      '우리 팀은 `main`에 직접 커밋하지 않고, 기능 브랜치에서 작업한 뒤 PR로 합치는 규칙을 씁니다. 다행히 아직 push는 하지 않았습니다.',
      '',
      '먼저 `git log --oneline`과 `git status`로 상황을 확인해 보세요.',
    ),
    goal: '커밋 2개를 `feature/coupon` 브랜치로 옮기고, 로컬 `main`은 원격(`origin/main`)과 같은 상태로 되돌리세요. 마지막에는 `feature/coupon` 브랜치에 있어야 합니다.',
    concepts: md(
      '### 브랜치는 "커밋을 가리키는 이름표"',
      '브랜치는 커밋들의 복사본이 아니라, 특정 커밋 하나를 가리키는 **가벼운 이름표**입니다. 그래서 커밋을 "옮기는" 것은 사실 이름표를 붙였다 떼는 작업입니다.',
      '',
      '### 해결 아이디어',
      '- 1. 지금 위치(쿠폰 커밋 2개가 있는 곳)에 `feature/coupon` 이름표를 **새로 붙입니다**. 이제 커밋들은 이 브랜치가 지켜 줍니다.',
      '- 2. `main` 이름표를 원래 자리(`origin/main`)로 **되돌립니다**.',
      '',
      '### git reset --hard',
      '`git reset --hard <커밋>` 은 현재 브랜치의 이름표를 그 커밋으로 옮기고, 작업 폴더도 그 상태로 맞춥니다. 강력한 만큼 위험해서 **다른 브랜치가 커밋을 붙잡고 있는지 확인한 뒤에** 써야 합니다. 순서가 중요합니다. 브랜치를 먼저 만들고 reset 하세요.',
    ),
    hints: [
      '커밋을 지우거나 다시 만들 필요가 없습니다. 지금 위치에 브랜치를 하나 만들기만 하면 커밋들은 그 브랜치에 속하게 됩니다.',
      '`git branch feature/coupon` 으로 이름표를 붙이세요. 그래프에서 `main`과 `feature/coupon`이 같은 커밋을 가리키는 게 보입니다.',
      '그다음 `git reset --hard origin/main` 으로 main을 되돌리고, `git switch feature/coupon` 으로 이동하세요.',
    ],
    solution: [
      { cmd: 'git log --oneline', why: '맨 위 커밋 2개가 쿠폰 작업이고, 그 아래 `origin/main` 표시가 원래 main의 위치입니다.' },
      {
        cmd: 'git branch feature/coupon',
        why: '지금 커밋 위치에 `feature/coupon` 브랜치를 만듭니다. 이동하지는 않고 이름표만 붙입니다. 이제 쿠폰 커밋들은 안전합니다.',
      },
      {
        cmd: 'git reset --hard origin/main',
        why: '`main` 을 원격과 같은 위치로 되돌립니다. 쿠폰 커밋은 `feature/coupon` 이 가리키고 있으므로 사라지지 않습니다.',
      },
      { cmd: 'git switch feature/coupon', why: '기능 브랜치로 이동해서 작업을 이어갑니다.' },
    ],
    wrapUp: md(
      '**브랜치는 이름표**라는 것만 기억하면 "커밋 옮기기"는 어렵지 않습니다: 새 이름표를 붙이고 → 옛 이름표를 되돌린다.',
      '',
      '- 순서를 바꿔서 `reset --hard` 를 먼저 하면 커밋을 가리키는 이름표가 없어집니다. (그래도 `git reflog` 로 찾을 수 있습니다. 별도 훈련에서 다룹니다.)',
      '- 이미 push 까지 해 버렸다면 이야기가 달라집니다. 공유된 히스토리를 reset 하면 안 되고 `git revert` 를 써야 합니다.',
      '- 작업 시작 전에 `git status` 로 현재 브랜치를 확인하는 습관이 가장 좋은 예방입니다.',
    ),
  },

  setup(sb) {
    sb.me.commit('Add coupon apply', {
      'src/coupon.js': `function applyCoupon(price, coupon) {
  return Math.max(0, price - coupon.amount);
}

module.exports = { applyCoupon };
`,
    });
    sb.me.commit('Add coupon validation', {
      'src/coupon.js': `function validateCoupon(coupon, now) {
  return coupon.expiresAt > now;
}

function applyCoupon(price, coupon) {
  return Math.max(0, price - coupon.amount);
}

module.exports = { applyCoupon, validateCoupon };
`,
    });
  },

  checks: [
    {
      label: 'feature/coupon 브랜치에 쿠폰 커밋 2개가 있다',
      test: (sb) => {
        const text = sb.show(sb.project, 'feature/coupon:src/coupon.js');
        return text.includes('applyCoupon') && text.includes('validateCoupon');
      },
    },
    {
      label: '로컬 main이 origin/main과 같은 위치로 돌아갔다',
      test: (sb) => sb.localRev('main') === sb.state.baseSha && sb.localRev('origin/main') === sb.state.baseSha,
    },
    {
      label: '현재 feature/coupon 브랜치에 있다',
      test: (sb) => sb.currentBranch() === 'feature/coupon',
    },
  ],
};
