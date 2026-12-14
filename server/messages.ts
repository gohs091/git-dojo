import type { Locale } from '../shared/i18n.ts';
import type { ShellSyntaxReason } from './shell.ts';

/** Every server-side string a learner can see, per language. Git's own output is always English (LC_ALL=C). */
export interface ServerMessages {
  /** Prefix that marks messages from the dojo itself, as opposed to git's output. */
  tag: string;
  help: string;
  commandNotFound(name: string): string;
  isDirectory(name: string): string;
  rmHome: string;
  mvUsage: string;
  catUsage: string;
  gitNotFound(detail: string): string;
  timedOut: string;
  noEditor: string;
  editorNoFile: string;
  editorOpened(file: string): string;
  outsideHome: string;
  outsideProject: string;
  gitDirNotEditable: string;
  shell: Record<ShellSyntaxReason, string>;
  http: {
    requestTooLarge: string;
    invalidJson: string;
    sessionExpired: string;
    missingValue(name: string): string;
    unknownScenario: string;
    jsonOnly: string;
    noBuild: string;
  };
}

const en: ServerMessages = {
  tag: '[dojo]',
  help: `[dojo] Available commands
  git ...                Real git, run as-is
  ls [-a] [path]         List files
  cat <file>             Show a file
  cd <path> / pwd        Change / print directory
  code <file>            Open a file in the editor (vi, vim and nano do the same)
  echo text > file       Write a file (>> appends)
  touch, mkdir, rm, mv   Manage files
  clear                  Clear the screen

  * No editor window can open here, so write commit messages with git commit -m "message".
  * If things get tangled, the "Start over" button at the top rebuilds the scenario.
`,
  commandNotFound: (name) =>
    `bash: ${name}: command not found\n[dojo] Only git and a few basic commands are available here. Type help to see them.\n`,
  isDirectory: (name) => `${name}: Is a directory (use rm -r to delete a folder)`,
  rmHome: 'rm: the home folder cannot be deleted.',
  mvUsage: 'usage: mv <source> <target>',
  catUsage: 'usage: cat <file>',
  gitNotFound: (detail) => `Could not run git: ${detail}\n`,
  timedOut: '\n[dojo] The command took too long and was stopped.\n',
  noEditor: '[dojo] No editor window can open here. Write the message directly, like git commit -m "message".\n',
  editorNoFile: '[dojo] Tell me which file to open, e.g. code src/config.js\n',
  editorOpened: (file) => `[dojo] Opened ${file} in the editor.\n`,
  outsideHome: "[dojo] You can't leave the dojo (outside ~).",
  outsideProject: '[dojo] Only files inside the project folder (~/shop-api) can be opened.',
  gitDirNotEditable: 'Files inside .git cannot be opened in the editor.',
  shell: {
    unclosedQuote: 'Unclosed quote.',
    missingRedirectTarget: 'A file name is required after a redirect (>).',
    pipeUnsupported: "This practice terminal doesn't support pipes (|).",
  },
  http: {
    requestTooLarge: 'The request is too large.',
    invalidJson: 'Invalid JSON.',
    sessionExpired: 'This session has expired. Press "Start over".',
    missingValue: (name) => `A value for ${name} is required.`,
    unknownScenario: 'No such scenario.',
    jsonOnly: 'Only application/json is accepted.',
    noBuild: 'No built UI found. Run `npm run build` and try again, or use `npm run dev` while developing.',
  },
};

const ko: ServerMessages = {
  tag: '[훈련장]',
  help: `[훈련장] 사용할 수 있는 명령
  git ...                실제 git 이 그대로 실행됩니다
  ls [-a] [경로]         파일 목록
  cat <파일>             파일 내용 보기
  cd <경로> / pwd        폴더 이동 / 현재 위치
  code <파일>            에디터로 파일 열기 (vi, vim, nano 도 같은 동작)
  echo 내용 > 파일       파일 쓰기 (>> 는 이어 쓰기)
  touch, mkdir, rm, mv   파일 관리
  clear                  화면 지우기

  * 에디터 창이 뜨지 않는 환경이라 커밋 메시지는 git commit -m "메시지" 로 적어 주세요.
  * 완전히 꼬였다면 위쪽의 "처음부터 다시" 버튼으로 상황을 다시 만들 수 있습니다.
`,
  commandNotFound: (name) =>
    `bash: ${name}: command not found\n[훈련장] 여기서는 git 과 몇 가지 기본 명령만 쓸 수 있어요. help 를 입력해 보세요.\n`,
  isDirectory: (name) => `${name}: Is a directory (폴더를 지우려면 rm -r)`,
  rmHome: 'rm: 홈 폴더는 지울 수 없습니다.',
  mvUsage: '사용법: mv <원본> <대상>',
  catUsage: '사용법: cat <파일>',
  gitNotFound: (detail) => `git 을 실행할 수 없습니다: ${detail}\n`,
  timedOut: '\n[훈련장] 명령이 너무 오래 걸려서 중단했습니다.\n',
  noEditor: '[훈련장] 여기서는 에디터 창이 뜨지 않아요. git commit -m "메시지" 처럼 메시지를 직접 적어 주세요.\n',
  editorNoFile: '[훈련장] 열 파일을 지정해 주세요. 예: code src/config.js\n',
  editorOpened: (file) => `[훈련장] 에디터에서 ${file} 을(를) 열었습니다.\n`,
  outsideHome: '[훈련장] 훈련장 밖(~ 바깥)으로는 나갈 수 없습니다.',
  outsideProject: '[훈련장] 프로젝트 폴더(~/shop-api) 안의 파일만 열 수 있습니다.',
  gitDirNotEditable: '.git 폴더 안은 에디터로 열 수 없습니다.',
  shell: {
    unclosedQuote: '따옴표가 닫히지 않았습니다.',
    missingRedirectTarget: '리다이렉트(>) 뒤에 파일 이름이 필요합니다.',
    pipeUnsupported: '이 훈련 터미널은 파이프(|)를 지원하지 않습니다.',
  },
  http: {
    requestTooLarge: '요청이 너무 큽니다.',
    invalidJson: '잘못된 JSON 입니다.',
    sessionExpired: '세션이 만료됐습니다. "처음부터 다시"를 눌러 주세요.',
    missingValue: (name) => `${name} 값이 필요합니다.`,
    unknownScenario: '없는 시나리오입니다.',
    jsonOnly: 'application/json 만 받습니다.',
    noBuild: '빌드된 화면이 없습니다. `npm run build` 후 다시 실행하거나, 개발 중에는 `npm run dev` 를 사용하세요.',
  },
};

const MESSAGES: Record<Locale, ServerMessages> = { en, ko };

export function messages(locale: Locale): ServerMessages {
  return MESSAGES[locale];
}
