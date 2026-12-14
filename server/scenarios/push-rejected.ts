import { BASE } from '../sandbox.ts';
import { md, type ScenarioDef } from './types.ts';

const myCart = BASE.cart.replace(
  'module.exports = { addItem, removeItem };',
  `function calculateTotal(cart) {
  return cart.items.reduce((sum, i) => sum + i.price, 0);
}

module.exports = { addItem, removeItem, calculateTotal };`,
);

export const pushRejected: ScenarioDef = {
  id: 'push-rejected',
  level: 1,
  tags: ['push', 'pull', 'rebase'],

  setup(sb) {
    sb.state.mateSha = sb.mate.commit('Add product list endpoint', {
      'src/products.js': `function listProducts(db) {
  return db.products.filter((p) => p.visible);
}

module.exports = { listProducts };
`,
    });
    sb.mate.git('push');
    sb.me.commit('Add cart total calculation', { 'src/cart.js': myCart });
  },

  checks: [
    { test: (sb) => sb.isAncestor(sb.project, sb.state.mateSha, 'HEAD') },
    { test: (sb) => sb.show(sb.remote, 'main:src/cart.js').includes('calculateTotal') },
    { test: (sb) => sb.isAncestor(sb.remote, sb.state.mateSha, 'main') },
    { test: (sb) => sb.localRev('main') !== null && sb.localRev('main') === sb.remoteRev('main') },
  ],

  solution: [
    { cmd: 'git push', expectFail: true },
    { cmd: 'git pull', expectFail: true },
    { cmd: 'git pull --rebase' },
    { cmd: 'git push' },
  ],

  text: {
    en: {
      title: 'Your push was rejected',
      summary: 'You finished your work and pushed, only to get rejected. A teammate pushed first.',
      story: md(
        'You built the cart total feature (`calculateTotal`) and committed it to `main`.',
        '',
        "All that's left before you head home is `git push`... but in the meantime, your teammate Jisoo got there first and pushed some work. Of course, you don't know that yet.",
        '',
        'Go ahead and run `git push` to see what happens.',
      ),
      goal: "Get your commit onto `main` on the remote repository (origin) without deleting your teammate's commit.",
      concepts: md(
        '### The repository lives in three places',
        '- **The remote repository (origin)**: the real repository your team shares',
        '- **`origin/main`**: a marker your machine keeps to remember "the last time I checked, remote main was here." It does not update on its own.',
        '- **`main`**: your local branch',
        '',
        '### Why a push gets rejected',
        "By default, a push is only allowed to **move the remote branch forward (fast-forward)**. If the remote has commits you don't have, pushing yours as-is would wipe those commits out, so git stops you. It's not an error; it's a **safety net**.",
        '',
        '### pull = fetch + combine',
        '`git pull` downloads new commits from the remote (`fetch`) and combines them with your branch. There are two ways to combine them.',
        '- `git pull --no-rebase` (merge): creates a **merge commit** that joins the two lines of history.',
        "- `git pull --rebase`: temporarily lifts your commits off and **reattaches them after** your teammate's commits. History stays as one clean line.",
        '',
        "If both sides have new commits (diverged) and you haven't picked a method, recent versions of git stop with `Need to specify how to reconcile divergent branches` and ask which one to use.",
      ),
      hints: [
        'Look for `rejected` and `fetch first` in the error message. It means "the remote has commits you don\'t know about, so fetch them first."',
        "After `git fetch`, run `git log --oneline --graph --all` or look at the graph on the right. You'll see that `main` and `origin/main` have split into two paths.",
        "Use `git pull --rebase` to replay your commit on top of your teammate's, then run `git push`.",
      ],
      steps: [
        "You get `! [rejected] main -> main (fetch first)`. It means the remote has a commit you don't have (Jisoo's).",
        'You get `Need to specify how to reconcile divergent branches`. You have a new commit and so does the remote, so git wants you to choose whether to combine them with a merge or a rebase. (The fetch already happened, so you can now see the split in the graph.)',
        "Moves your commit so it sits after your teammate's. You each changed different files, so it finishes without conflicts.",
        'Your `main` is now directly ahead of the remote `main` (fast-forward), so the push is accepted.',
      ],
      checks: [
        "Your teammate's commit is in your local history",
        'Your commit (calculateTotal) is on remote main',
        "Your teammate's commit is still on the remote",
        'Local main matches remote main',
      ],
      wrapUp: md(
        '**A rejected push isn\'t an accident. It\'s git telling you "get the latest first."** If you panic and run `git push --force`, you\'ll wipe out your teammate\'s commit.',
        '',
        '- The order is always **pull → check → push**',
        '- If being asked every time gets old, set a default with `git config --global pull.rebase true` (or `false`).',
        '- Make a habit of running `git fetch` and `git status` right before you push to see whether you\'re "behind", and you\'ll spot a rejection before it happens.',
      ),
    },
    ko: {
      title: 'push가 거절됐다',
      summary: '작업을 끝내고 push 했더니 rejected. 동료가 먼저 push 한 상황입니다.',
      story: md(
        '장바구니 합계 기능(`calculateTotal`)을 만들어서 `main`에 커밋까지 끝냈습니다.',
        '',
        '퇴근 전에 `git push`만 하면 되는데... 그 사이에 동료 지수 님이 먼저 자기 작업을 push 해 두었습니다. 물론 나는 아직 그 사실을 모릅니다.',
        '',
        '일단 `git push`를 쳐서 무슨 일이 일어나는지 확인해 보세요.',
      ),
      goal: '동료의 커밋을 지우지 않고, 내 커밋을 원격 저장소(origin)의 `main`에 올리세요.',
      concepts: md(
        '### 저장소는 세 군데에 있다',
        '- **원격 저장소(origin)**: 팀이 공유하는 진짜 저장소',
        '- **`origin/main`**: 내 PC가 "마지막으로 확인했을 때 원격 main은 여기였다"라고 기억하는 표시. 자동으로 갱신되지 않습니다.',
        '- **`main`**: 내 로컬 브랜치',
        '',
        '### push가 거절되는 이유',
        'push는 기본적으로 원격 브랜치를 **앞으로 전진(fast-forward)** 시키는 것만 허용합니다. 원격에 내가 갖고 있지 않은 커밋이 있으면, 내 것을 그대로 올릴 경우 그 커밋이 사라지기 때문에 git이 막아 줍니다. 에러가 아니라 **안전장치**입니다.',
        '',
        '### pull = fetch + 합치기',
        '`git pull`은 원격의 새 커밋을 가져오고(`fetch`), 내 브랜치와 합칩니다. 합치는 방법은 두 가지입니다.',
        '- `git pull --no-rebase` (merge): 두 갈래를 잇는 **머지 커밋**을 하나 만듭니다.',
        '- `git pull --rebase`: 내 커밋을 잠시 떼어 냈다가 동료 커밋 **뒤에 다시 붙입니다**. 히스토리가 한 줄로 깔끔해집니다.',
        '',
        '양쪽 모두 새 커밋이 있는데(diverged) 방법을 정해 두지 않았다면, 최신 git은 `Need to specify how to reconcile divergent branches` 라며 어떤 방법을 쓸지 묻습니다.',
      ),
      hints: [
        '에러 메시지에서 `rejected`, `fetch first` 를 찾아보세요. "원격에 네가 모르는 커밋이 있으니 먼저 가져와라"는 뜻입니다.',
        '`git fetch` 후에 `git log --oneline --graph --all` 을 치거나 오른쪽 그래프를 보면, `main`과 `origin/main`이 두 갈래로 갈라진 것이 보입니다.',
        '`git pull --rebase` 로 동료 커밋 위에 내 커밋을 다시 올린 다음, `git push` 하세요.',
      ],
      steps: [
        '`! [rejected] main -> main (fetch first)` 가 뜹니다. 원격에 내가 갖고 있지 않은 커밋(지수 님의 커밋)이 있다는 뜻입니다.',
        '`Need to specify how to reconcile divergent branches` 가 뜹니다. 나도 새 커밋이 있고 원격에도 새 커밋이 있어서, merge로 합칠지 rebase로 합칠지 정해 달라는 뜻입니다. (fetch는 이미 됐기 때문에 이제 그래프에서 갈라진 모습을 볼 수 있습니다.)',
        '내 커밋을 동료의 커밋 뒤로 옮겨 붙입니다. 서로 다른 파일을 고쳤기 때문에 충돌 없이 끝납니다.',
        '이제 내 `main`이 원격 `main`의 바로 앞에 있으므로(fast-forward) push가 받아들여집니다.',
      ],
      checks: [
        '동료의 커밋을 내 로컬로 가져왔다',
        '내 커밋(calculateTotal)이 원격 main에 올라갔다',
        '동료의 커밋이 원격에 그대로 남아 있다',
        '로컬 main과 원격 main이 같다',
      ],
      wrapUp: md(
        '**push 거절은 사고가 아니라 "먼저 최신 상태를 받아와라"는 안내**입니다. 당황해서 `git push --force`를 치면 동료의 커밋을 지워 버리게 됩니다.',
        '',
        '- 순서는 항상 **가져오기(pull) → 확인 → 올리기(push)**',
        '- 매번 묻는 게 귀찮다면 `git config --global pull.rebase true` (또는 `false`)로 기본 방식을 정해 둘 수 있습니다.',
        '- push 직전에 `git fetch`와 `git status`로 "behind" 여부를 확인하는 습관을 들이면 거절을 미리 알 수 있습니다.',
      ),
    },
  },
};
