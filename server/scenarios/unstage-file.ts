import { BASE } from '../sandbox.ts';
import { md, type ScenarioDef } from './types.ts';

const fixedDiscount = BASE.discount.replace('  return price - price * RATE;', '  return Math.round(price * (1 - RATE));');
const debugConfig = BASE.config.replace("logLevel: 'info'", "logLevel: 'debug'");

export const unstageFile: ScenarioDef = {
  id: 'unstage-file',
  level: 1,
  tags: ['add', 'restore'],

  setup(sb) {
    sb.me.write('src/discount.js', fixedDiscount);
    sb.me.write('src/config.js', debugConfig);
    sb.me.git('add', '.');
  },

  checks: [
    { test: (sb) => sb.show(sb.project, 'HEAD:src/discount.js').includes('Math.round') },
    { test: (sb) => !sb.show(sb.project, 'HEAD:src/config.js').includes("'debug'") },
    { test: (sb) => sb.readWork('src/config.js').includes("logLevel: 'debug'") },
  ],

  solution: [
    { cmd: 'git status' },
    { cmd: 'git restore --staged src/config.js' },
    { cmd: 'git status' },
    { cmd: 'git commit -m "Round discounted prices"' },
    { cmd: 'git diff' },
  ],

  text: {
    en: {
      title: "Staged a file you didn't mean to",
      summary: '`git add .` also staged your local debug setting. Commit only the real fix, and keep the debug setting on your machine.',
      story: md(
        'You fixed a bug in `src/discount.js`: discounted prices came out with decimals, like `8999.1`.',
        '',
        "While testing, you also turned `logLevel` up to `'debug'` in `src/config.js`. That's only for your machine; the team keeps it at `'info'`.",
        '',
        "Out of habit you ran `git add .`, and now both files are staged. You haven't committed yet.",
        '',
        'Check with `git status`.',
      ),
      goal: 'Commit only the `src/discount.js` fix. Keep the debug setting in your working folder, uncommitted.',
      concepts: md(
        '### Three places a change can live',
        '- **Working folder:** the files you edit.',
        '- **Staging area** (the index): the snapshot your next commit will record. `git add` copies changes here.',
        '- **Repository:** the commits.',
        '',
        '`git commit` records only what is in the staging area. So to leave a file out of a commit, you just take it out of the staging area. Your edits can stay.',
        '',
        '### Two very different restores',
        '- `git restore --staged <file>`: takes the file out of the staging area. **Your edits stay.** Safe.',
        '- `git restore <file>` (no `--staged`): throws away your edits in the working folder. This cannot be undone.',
        '',
        'Older tutorials use `git reset HEAD <file>` to unstage. It does the same as `git restore --staged`.',
      ),
      hints: [
        'Run `git status` and read the line in parentheses under `Changes to be committed`.',
        "You only need to take `src/config.js` out of the staging area, not undo your edit. That's `git restore --staged`.",
        '`git restore --staged src/config.js`, then `git commit -m "Round discounted prices"`.',
      ],
      steps: [
        'Both files are under `Changes to be committed`. Git even prints the way out: `(use "git restore --staged <file>..." to unstage)`.',
        'Takes `src/config.js` out of the staging area. Only the staging area changes; the debug setting in your working folder stays.',
        'Now only `src/discount.js` is staged, and `src/config.js` is back under `Changes not staged for commit`.',
        "Commits only what's staged: the discount fix.",
        'Your debug setting is still in the working folder, uncommitted.',
      ],
      checks: [
        'The last commit has the discount.js fix',
        "The commit doesn't include the debug setting",
        'The debug setting is still in your working folder',
      ],
      wrapUp: md(
        '**`git add .` stages everything, so check `git status` before every commit.**',
        '',
        '- Unstage with `git restore --staged <file>`. Your edits stay.',
        "- Don't drop the `--staged`: plain `git restore <file>` erases your edits.",
        "- In your own terminal, `git add -p` shows each change and asks whether to stage it, so you notice stray edits before they get in. (It's interactive, so it doesn't work in the dojo.)",
        "- For settings that only apply to your machine, teams usually keep a separate untracked file (like `.env` or `config.local.js`) listed in `.gitignore`, so it can't be staged by accident.",
      ),
    },
    ko: {
      title: '엉뚱한 파일까지 stage 했다',
      summary: '`git add .` 에 로컬 디버그 설정까지 딸려 들어갔습니다. 진짜 수정만 커밋하고, 디버그 설정은 내 PC에 남겨 두세요.',
      story: md(
        '`src/discount.js` 의 버그를 고쳤습니다. 할인된 가격이 `8999.1` 처럼 소수점으로 나오던 문제입니다.',
        '',
        "테스트하면서 `src/config.js` 의 `logLevel` 도 `'debug'` 로 올려 두었습니다. 내 PC에서만 쓰는 설정이고, 팀은 `'info'` 를 씁니다.",
        '',
        '습관처럼 `git add .` 를 쳤더니 두 파일이 모두 stage 됐습니다. 아직 커밋은 하지 않았습니다.',
        '',
        '`git status` 로 확인해 보세요.',
      ),
      goal: '`src/discount.js` 수정만 커밋하세요. 디버그 설정은 커밋하지 않은 채 작업 폴더에 남아 있어야 합니다.',
      concepts: md(
        '### 변경이 머무는 세 곳',
        '- **작업 폴더**: 내가 편집하는 파일들.',
        '- **staging area** (index): 다음 커밋에 기록될 스냅샷. `git add` 가 변경을 여기로 복사합니다.',
        '- **저장소**: 커밋들.',
        '',
        '`git commit` 은 staging area에 있는 것만 기록합니다. 그래서 파일을 커밋에서 빼려면 staging area에서 꺼내기만 하면 됩니다. 편집한 내용은 그대로 두어도 됩니다.',
        '',
        '### 전혀 다른 두 restore',
        '- `git restore --staged <파일>`: 파일을 staging area에서 꺼냅니다. **편집한 내용은 남습니다.** 안전합니다.',
        '- `git restore <파일>` (`--staged` 없이): 작업 폴더의 편집 내용을 버립니다. 되돌릴 수 없습니다.',
        '',
        '오래된 자료에서는 unstage에 `git reset HEAD <파일>` 을 씁니다. `git restore --staged` 와 같은 동작입니다.',
      ),
      hints: [
        '`git status` 를 치고, `Changes to be committed` 아래 괄호 안의 안내를 읽어 보세요.',
        '`src/config.js` 의 편집을 되돌릴 필요는 없고, staging area에서 꺼내기만 하면 됩니다. 그게 `git restore --staged` 입니다.',
        '`git restore --staged src/config.js` 후 `git commit -m "Round discounted prices"`.',
      ],
      steps: [
        '두 파일이 모두 `Changes to be committed` 아래에 있습니다. 빠져나가는 방법도 git이 알려 줍니다: `(use "git restore --staged <file>..." to unstage)`.',
        '`src/config.js` 를 staging area에서 꺼냅니다. 바뀌는 건 staging area뿐이고, 작업 폴더의 디버그 설정은 그대로입니다.',
        '이제 `src/discount.js` 만 stage 되어 있고, `src/config.js` 는 `Changes not staged for commit` 으로 돌아갔습니다.',
        'stage 된 것만 커밋합니다. 할인 수정만 들어갑니다.',
        '디버그 설정은 커밋되지 않은 채 작업 폴더에 남아 있습니다.',
      ],
      checks: [
        '마지막 커밋에 discount.js 수정이 들어 있다',
        '커밋에 디버그 설정이 들어가지 않았다',
        '디버그 설정이 작업 폴더에 남아 있다',
      ],
      wrapUp: md(
        '**`git add .` 는 모든 것을 stage 합니다. 커밋 전에는 꼭 `git status` 를 확인하세요.**',
        '',
        '- unstage는 `git restore --staged <파일>`. 편집한 내용은 남습니다.',
        '- `--staged` 를 빠뜨리지 마세요. 그냥 `git restore <파일>` 은 편집 내용을 지웁니다.',
        '- 내 터미널에서는 `git add -p` 를 써 보세요. 변경을 하나씩 보여 주며 stage 할지 묻기 때문에, 섞여 들어간 수정을 미리 알아챌 수 있습니다. (입력을 주고받는 명령이라 도장 안에서는 동작하지 않습니다.)',
        '- 내 PC에서만 쓰는 설정은 보통 git이 추적하지 않는 별도 파일(`.env`, `config.local.js` 등)로 빼고 `.gitignore` 에 등록해서, 실수로 stage 될 일이 없게 합니다.',
      ),
    },
  },
};
