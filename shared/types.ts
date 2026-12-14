/** One step of a solution, as shown in the UI: a terminal command (`cmd`) or an editor change (`edit`). */
export interface SolutionStep {
  /** Command shown to the learner. */
  cmd?: string;
  /** Command the test runner executes instead of `cmd`. `{{key}}` is replaced with a scenario state value. */
  run?: string;
  edit?: { file: string; content: string };
  why: string;
  /** This step is expected to fail (it demonstrates the error). */
  expectFail?: boolean;
}

/** A scenario localized into one language. */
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
