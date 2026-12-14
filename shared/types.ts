/** 해설 한 단계. cmd(터미널 명령) 또는 edit(에디터에서 파일 수정) 중 하나. */
export interface SolutionStep {
  /** 화면에 보여줄 명령 */
  cmd?: string;
  /** 자동 검증에서 실제로 실행할 명령. `{{key}}` 는 시나리오 state 값으로 치환된다. 없으면 cmd 를 쓴다. */
  run?: string;
  edit?: { file: string; content: string };
  why: string;
  /** 이 단계는 에러가 나는 것이 정상 (에러를 직접 보여주기 위한 단계) */
  expectFail?: boolean;
}

export interface ScenarioMeta {
  id: string;
  title: string;
  level: 1 | 2 | 3;
  tags: string[];
  summary: string;
  story: string;
  goal: string;
  concepts: string;
  hints: string[];
  solution: SolutionStep[];
  wrapUp: string;
}

export interface CheckState {
  label: string;
  done: boolean;
}

export interface FileEntry {
  path: string;
  conflict: boolean;
}

export interface View {
  cwd: string;
  branch: string | null;
  state: string | null;
  checks: CheckState[];
  solved: boolean;
  graphLocal: string;
  graphRemote: string;
  files: FileEntry[];
}

export interface StartResult {
  sessionId: string;
  view: View;
}

export interface ExecResult {
  output: string;
  clear?: boolean;
  openFile?: string;
  view: View;
}
