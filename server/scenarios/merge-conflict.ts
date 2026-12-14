import { BASE, hasMarkers } from '../sandbox.ts';
import { md, type ScenarioDef } from './types.ts';

const resolved = `module.exports = {
  port: 3000,
  dbHost: 'localhost',
  logLevel: 'info',
  loginRetry: 5,
  sessionTimeout: 1800,
};
`;

export const mergeConflict: ScenarioDef = {
  id: 'merge-conflict',
  level: 2,
  tags: ['merge', 'conflict'],

  setup(sb) {
    sb.me.git('switch', '-c', 'feature/login');
    sb.me.commit('Add login with retry limit', {
      'src/config.js': BASE.config.replace("  logLevel: 'info',", "  logLevel: 'info',\n  loginRetry: 5,"),
      'src/login.js': `const config = require('./config');

function login(user, password, attempts) {
  if (attempts >= config.loginRetry) {
    throw new Error('too many attempts');
  }
  return user.password === password;
}

module.exports = { login };
`,
    });

    sb.mate.commit('Add session timeout setting', {
      'src/config.js': BASE.config.replace("  logLevel: 'info',", "  logLevel: 'info',\n  sessionTimeout: 1800,"),
    });
    sb.mate.git('push');

    sb.me.git('switch', 'main');
    sb.me.git('pull');
    sb.me.git('switch', 'feature/login');
  },

  checks: [
    { test: (sb) => sb.currentBranch() === 'feature/login' && sb.isAncestor(sb.project, 'main', 'feature/login') },
    {
      test: (sb) => {
        const text = sb.show(sb.project, 'feature/login:src/config.js');
        return text.includes('loginRetry') && text.includes('sessionTimeout') && !hasMarkers(text);
      },
    },
    { test: (sb) => sb.isClean() },
  ],

  solution: [
    { cmd: 'git merge main', expectFail: true },
    { cmd: 'git status' },
    { edit: { file: 'src/config.js', content: resolved } },
    { cmd: 'git add src/config.js' },
    { cmd: 'git commit -m "Merge main into feature/login"' },
  ],

  text: {
    en: {
      title: 'Your first merge conflict',
      summary: "You're merging main into your branch, but both sides changed the same spot in the same file.",
      story: md(
        'While building the login feature on the `feature/login` branch, you added a `loginRetry` setting to `src/config.js`.',
        '',
        'Meanwhile, Jisoo added a `sessionTimeout` setting to `main`, in the same spot in the same file.',
        '',
        'Before opening a PR, you want to bring the latest `main` into your branch. Try running `git merge main`.',
      ),
      goal: 'Merge `main` into `feature/login`. You need **both** settings (`loginRetry` and `sessionTimeout`).',
      concepts: md(
        '### Why do conflicts happen?',
        'If two branches changed **different places**, git combines them on its own. But if they changed **the same spot** in different ways, git has no way of knowing which one is right. So it hands the decision to a human, and that is a conflict. It is not a breakage; it is a **question**.',
        '',
        '### Reading conflict markers',
        '```',
        '<<<<<<< HEAD',
        'your side (current branch)',
        '=======',
        'incoming side (the branch being merged)',
        '>>>>>>> main',
        '```',
        'These three marker lines (`<<<<<<<`, `=======`, `>>>>>>>`) are temporary markers that git put there. They must not be left in the final file.',
        '',
        '### How to resolve it',
        '- 1. Open the file and edit it by hand into **exactly what you want in the end** (pick one side, keep both, or rewrite it; any of these is fine).',
        '- 2. Delete the three marker lines.',
        '- 3. Run `git add <file>` to tell git "this is resolved."',
        '- 4. Run `git commit` to finish the merge.',
        '',
        'If you want to give up partway and go back to before the merge, use `git merge --abort`.',
      ),
      hints: [
        'After `git merge main`, check `git status`. `both modified: src/config.js` is the conflicted file, and your terminal prompt shows `MERGING`.',
        'Click `src/config.js` in the file list on the right to open it. Keep both the `loginRetry` line and the `sessionTimeout` line, delete only the `<<<<<<<`, `=======` and `>>>>>>>` lines, then save.',
        'After saving: `git add src/config.js` → `git commit -m "Merge main into feature/login"`.',
      ],
      steps: [
        'You get `CONFLICT (content): Merge conflict in src/config.js`, because both sides added a different line in the same spot. The merge is now paused in an "in progress" state.',
        'git tells you which file is in conflict (`both modified`) and what to do next.',
        'You need both settings, so keep the lines from both sides and delete only the three conflict marker lines.',
        'Tells git you resolved the conflict in this file.',
        'Creates the merge commit that finishes the merge. This commit has two parents (the previous commit on `feature/login`, and `main`).',
      ],
      checks: [
        "main's changes are merged into feature/login",
        'config.js keeps both settings (no conflict markers)',
        'The merge is finished and the working folder is clean',
      ],
      wrapUp: md(
        '**A conflict is git asking you "which of these is right?"** Edit the file into the final shape you want → `add` → `commit`, and you\'re done.',
        '',
        '- It\'s not always a matter of picking "mine" or "theirs." In real work, the most common case is like this one: you need to **keep both**.',
        "- If you don't understand what the other person's code is meant to do, don't guess; ask whoever wrote it. That's the fastest and safest route.",
        '- If things get tangled, `git merge --abort` takes you back to before the merge at any time.',
        '- The more often you merge main in, the smaller your conflicts will be.',
      ),
    },
    ko: {
      title: '첫 merge conflict',
      summary: '내 브랜치에 main을 합치려는데 같은 파일의 같은 위치를 둘 다 고쳤습니다.',
      story: md(
        '`feature/login` 브랜치에서 로그인 기능을 만들면서 `src/config.js`에 `loginRetry` 설정을 추가했습니다.',
        '',
        '그 사이 `main`에는 지수 님이 같은 파일의 같은 위치에 `sessionTimeout` 설정을 추가했습니다.',
        '',
        'PR을 올리기 전에 최신 `main`을 내 브랜치에 합쳐 두려고 합니다. `git merge main`을 실행해 보세요.',
      ),
      goal: '`main`을 `feature/login`에 merge 하세요. 두 설정(`loginRetry`, `sessionTimeout`)은 **모두** 필요합니다.',
      concepts: md(
        '### conflict는 왜 생길까',
        'git은 두 브랜치가 **서로 다른 곳**을 고쳤으면 알아서 합칩니다. 하지만 **같은 위치**를 서로 다르게 고쳤다면 어느 쪽이 맞는지 git은 알 수 없습니다. 그래서 사람에게 결정을 넘기는 것이 conflict입니다. 고장이 아니라 **질문**입니다.',
        '',
        '### 충돌 표시 읽는 법',
        '```',
        '<<<<<<< HEAD',
        '내 쪽(현재 브랜치)의 내용',
        '=======',
        '가져오는 쪽(merge 대상)의 내용',
        '>>>>>>> main',
        '```',
        '이 세 줄의 표시(`<<<<<<<`, `=======`, `>>>>>>>`)는 git이 넣어 둔 임시 표시입니다. 최종 파일에는 남아 있으면 안 됩니다.',
        '',
        '### 해결 순서',
        '- 1. 파일을 열어 **최종적으로 원하는 모습**으로 직접 고칩니다 (한쪽 선택, 둘 다 살리기, 새로 쓰기 모두 가능).',
        '- 2. 표시 세 줄을 지웁니다.',
        '- 3. `git add <파일>` 로 "해결했음"을 알립니다.',
        '- 4. `git commit` 으로 merge를 마무리합니다.',
        '',
        '도중에 포기하고 merge 전으로 돌아가려면 `git merge --abort` 입니다.',
      ),
      hints: [
        '`git merge main` 후 `git status` 를 보세요. `both modified: src/config.js` 가 충돌 난 파일이고, 터미널 프롬프트에 `MERGING` 이 표시됩니다.',
        '오른쪽 파일 목록에서 `src/config.js`를 클릭해 여세요. `loginRetry` 줄과 `sessionTimeout` 줄을 둘 다 남기고 `<<<<<<<`, `=======`, `>>>>>>>` 줄만 지운 뒤 저장합니다.',
        '저장 후 `git add src/config.js` → `git commit -m "Merge main into feature/login"` 입니다.',
      ],
      steps: [
        '`CONFLICT (content): Merge conflict in src/config.js` 가 뜹니다. 양쪽이 같은 위치에 서로 다른 줄을 추가했기 때문입니다. merge는 "진행 중" 상태로 멈춰 있습니다.',
        '어떤 파일이 충돌인지(`both modified`), 다음에 뭘 해야 하는지 git이 알려 줍니다.',
        '두 설정 모두 필요하므로 양쪽 줄을 다 남기고, 충돌 표시 세 줄만 지웁니다.',
        '이 파일의 충돌을 해결했다고 git에 알립니다.',
        'merge를 마무리하는 머지 커밋을 만듭니다. 이 커밋은 부모가 둘(`feature/login`의 이전 커밋, `main`)입니다.',
      ],
      checks: [
        'main의 변경이 feature/login에 합쳐졌다',
        'config.js에 두 설정이 모두 살아 있다 (충돌 표시 없음)',
        'merge가 마무리되어 작업 폴더가 깨끗하다',
      ],
      wrapUp: md(
        '**conflict는 "둘 중 뭐가 맞아?"라는 git의 질문**입니다. 파일을 원하는 최종 모습으로 고치고 → `add` → `commit` 하면 끝입니다.',
        '',
        '- 무조건 "내 것" 또는 "상대 것"을 고르는 게 아닙니다. 이번처럼 **둘 다 살려야** 하는 경우가 실무에서 가장 흔합니다.',
        '- 상대 코드의 의도를 모르겠다면 추측하지 말고 작성자에게 물어보세요. 그게 가장 빠르고 안전합니다.',
        '- 꼬였다 싶으면 `git merge --abort` 로 언제든 merge 전으로 돌아갈 수 있습니다.',
        '- main을 자주 합쳐 둘수록 충돌은 작아집니다.',
      ),
    },
  },
};
