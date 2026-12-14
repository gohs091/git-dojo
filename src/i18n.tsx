import { createContext, useContext, type ChangeEvent } from 'react';
import { DEFAULT_LOCALE, isLocale, LOCALE_NAMES, LOCALES, type Locale } from '../shared/i18n.ts';

/**
 * UI strings, per language. Strings may use inline Markdown (`code`, **bold**), rendered with <Inline>.
 * To add a language: add it to LOCALES in shared/i18n.ts, then add a `Messages` object here and in server/messages.ts.
 */
const en = {
  appName: 'Git Dojo',
  levels: { 1: 'Basics', 2: 'Real-world', 3: 'Rescue' } as Record<1 | 2 | 3, string>,
  language: 'Language',
  home: {
    intro:
      'Git accidents everyone hits on a team at least once, rebuilt with **real git**. Fix them yourself in the terminal. Nothing you break here matters.',
    progress: (solved: number, total: number) => `Progress: ${solved} / ${total} solved`,
    solved: 'Solved',
  },
  loading: 'Loading...',
  serverUnreachable: (error: string) => `Can't reach the server: ${error}`,
  serverHint: 'Make sure you started both the server and the UI with `npm run dev`.',
  play: {
    back: '← Scenarios',
    next: 'Next scenario →',
    restart: 'Start over',
    restartTitle: 'Rebuild the scenario from the beginning',
    setupFailed: (error: string) => `Couldn't prepare the scenario: ${error}`,
    settingUp: 'Setting up the scenario... (creating real repositories)',
    intro: (title: string) =>
      `[dojo] ${title}\nType help to see the available commands. To edit a file, click it in the file list on the right or type code <file>.`,
    errorLine: (message: string) => `[dojo] ${message}\n`,
    goals: 'Goals',
    allDone: 'All goals complete.',
    files: 'Files',
    conflict: 'conflict',
    local: 'Your local repository',
    remote: 'Remote (origin), as it really is',
    noCommits: '(no commits)',
    originNote:
      "In the local graph, `origin/main` is what your repository remembers from the last fetch/pull/push. The remote's real state may differ.",
  },
  guide: {
    tabs: { story: 'Story', concepts: 'Concepts', hints: 'Hints', solution: 'Solution' },
    whatHappened: 'What happened',
    goal: 'Goal',
    stuck:
      "Stuck? Read **Concepts** to see why this happens. If it's still hard, open the **Hints** one at a time.",
    hintsNote: 'Hints open one at a time. Each one gets closer to the answer.',
    hint: (n: number) => `Hint ${n}`,
    openHint: (n: number, opened: number, total: number) => `Open hint ${n} (${opened}/${total})`,
    allHintsOpen: "That's every hint. If you're still stuck, check the Solution tab.",
    solvedBanner: 'Solved! Compare what you did with the solution below.',
    howTo: 'How to fix it',
    expectFail: 'this error is expected',
    editStep: (file: string) => `In the editor, change \`${file}\` to the following and save`,
    manyWays:
      "There's more than one right answer. If every goal on the right is checked, a different approach is fine.",
    wrapUp: 'Wrap-up',
    locked: 'The solution unlocks once you solve the scenario.',
    lockedNote:
      'Struggling with it yourself is what makes it stick. Nothing you break here is permanent: "Start over" rebuilds everything, so experiment freely.',
    unlock: 'Show the solution anyway',
  },
  terminal: {
    running: 'Running...',
    inputLabel: 'Terminal command input',
  },
  editor: {
    unsaved: ' ● unsaved',
    markersLeft: (n: number) => `${n} conflict marker line${n === 1 ? '' : 's'} left`,
    save: 'Save (Ctrl+S)',
    close: 'Close',
    legend:
      'Between `<<<<<<<` and `=======` is **your current branch (HEAD)**; between `=======` and `>>>>>>>` is **the side being merged in**. Edit it into the final version you want, delete the three marker lines, and save.',
    editLabel: (path: string) => `Edit ${path}`,
  },
  api: {
    badResponse: (status: number) => `Bad response from the server (${status})`,
    failed: (status: number) => `Request failed (${status})`,
  },
};

export type Messages = typeof en;

const ko: Messages = {
  appName: 'Git 도장',
  levels: { 1: '입문', 2: '실전', 3: '위기' },
  language: '언어',
  home: {
    intro:
      '협업하다 한 번쯤 겪는 git 사고를 **진짜 git**으로 재현해 두었습니다. 터미널에서 직접 해결해 보세요. 여기서는 무엇을 망가뜨려도 괜찮습니다.',
    progress: (solved, total) => `진행: ${solved} / ${total} 해결`,
    solved: '해결',
  },
  loading: '불러오는 중...',
  serverUnreachable: (error) => `서버에 연결할 수 없습니다: ${error}`,
  serverHint: '`npm run dev` 로 서버와 화면을 함께 실행했는지 확인해 주세요.',
  play: {
    back: '← 목록',
    next: '다음 훈련 →',
    restart: '처음부터 다시',
    restartTitle: '상황을 처음 상태로 다시 만듭니다',
    setupFailed: (error) => `상황을 준비하지 못했습니다: ${error}`,
    settingUp: '상황을 만드는 중... (실제 저장소를 준비하고 있어요)',
    intro: (title) =>
      `[훈련장] ${title}\nhelp 를 입력하면 쓸 수 있는 명령을 볼 수 있어요. 파일을 고칠 때는 오른쪽 파일 목록을 클릭하거나 code <파일> 을 입력하세요.`,
    errorLine: (message) => `[훈련장] ${message}\n`,
    goals: '목표',
    allDone: '모든 목표를 달성했습니다.',
    files: '파일',
    conflict: '충돌',
    local: '내 로컬 저장소',
    remote: '원격 저장소 (origin) 의 실제 상태',
    noCommits: '(커밋 없음)',
    originNote:
      '로컬 그래프의 `origin/main` 은 마지막으로 fetch/pull/push 했을 때의 기억입니다. 원격의 실제 상태와 다를 수 있습니다.',
  },
  guide: {
    tabs: { story: '상황', concepts: '개념', hints: '힌트', solution: '해설' },
    whatHappened: '무슨 일이 일어났나',
    goal: '목표',
    stuck: '막히면 **개념** 탭에서 왜 이런 일이 생기는지 읽어 보고, 그래도 어려우면 **힌트**를 하나씩 열어 보세요.',
    hintsNote: '힌트는 한 번에 하나씩 열립니다. 뒤로 갈수록 정답에 가깝습니다.',
    hint: (n) => `힌트 ${n}`,
    openHint: (n, opened, total) => `힌트 ${n} 열기 (${opened}/${total})`,
    allHintsOpen: '힌트를 모두 열었습니다. 그래도 막히면 해설 탭을 확인하세요.',
    solvedBanner: '해결했습니다! 내가 한 방법과 아래 해설을 비교해 보세요.',
    howTo: '이렇게 해결합니다',
    expectFail: '에러가 나는 게 정상',
    editStep: (file) => `에디터에서 \`${file}\` 을 아래처럼 수정하고 저장`,
    manyWays: '정답이 하나는 아닙니다. 오른쪽 목표가 모두 체크되면 다른 방법이어도 괜찮습니다.',
    wrapUp: '정리',
    locked: '해설은 문제를 해결하면 열립니다.',
    lockedNote:
      '직접 부딪혀 보는 것이 가장 오래 기억에 남습니다. 여기서는 무엇을 망가뜨려도 "처음부터 다시"로 되돌릴 수 있으니 마음껏 시도해 보세요.',
    unlock: '그래도 지금 해설 보기',
  },
  terminal: {
    running: '실행 중...',
    inputLabel: '터미널 명령 입력',
  },
  editor: {
    unsaved: ' ● 저장 안 됨',
    markersLeft: (n) => `충돌 표시 ${n}줄 남음`,
    save: '저장 (Ctrl+S)',
    close: '닫기',
    legend:
      '`<<<<<<<` ~ `=======` 사이는 **현재 브랜치(HEAD)** 쪽, `=======` ~ `>>>>>>>` 사이는 **합치려는 쪽** 내용입니다. 원하는 최종 모습으로 고치고 표시 줄 3개를 지운 뒤 저장하세요.',
    editLabel: (path) => `${path} 편집`,
  },
  api: {
    badResponse: (status) => `서버 응답 오류 (${status})`,
    failed: (status) => `요청 실패 (${status})`,
  },
};

export const MESSAGES: Record<Locale, Messages> = { en, ko };

const STORAGE_KEY = 'git-dojo:locale';

/** Saved choice first, then the browser's preferred languages, then English. */
export function detectLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Storage can be blocked; fall through to the browser language.
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag.toLowerCase().split('-')[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

export function saveLocale(locale: Locale): void {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Not remembering the choice is fine.
  }
}

interface I18n {
  locale: Locale;
  t: Messages;
  setLocale(locale: Locale): void;
}

export const I18nContext = createContext<I18n>({ locale: DEFAULT_LOCALE, t: en, setLocale: () => {} });

export function useI18n(): I18n {
  return useContext(I18nContext);
}

export function LanguagePicker() {
  const { locale, t, setLocale } = useI18n();
  const onChange = (e: ChangeEvent<HTMLSelectElement>) => {
    if (isLocale(e.target.value)) setLocale(e.target.value);
  };
  return (
    <select className="btn lang-select" value={locale} onChange={onChange} aria-label={t.language}>
      {LOCALES.map((l) => (
        <option key={l} value={l}>
          {LOCALE_NAMES[l]}
        </option>
      ))}
    </select>
  );
}
