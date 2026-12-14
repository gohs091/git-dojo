import type { Locale } from '../../shared/i18n.ts';
import type { ScenarioMeta } from '../../shared/types.ts';
import type { Sandbox } from '../sandbox.ts';

/** A goal, verified by inspecting repository state (never by which commands were typed). */
export interface Check {
  test(sb: Sandbox): boolean;
}

/** One step of the reference solution. Its explanation lives in `ScenarioText.steps` at the same index. */
export interface Step {
  /** Command shown to the learner. */
  cmd?: string;
  /** Command the test runner executes instead of `cmd`. `{{key}}` is replaced with `sb.state[key]`. */
  run?: string;
  /** An editor step: replace `file` with `content`. */
  edit?: { file: string; content: string };
  /** This step is expected to fail (it demonstrates the error). */
  expectFail?: boolean;
}

/** Everything a learner reads, in one language. Markdown supports paragraphs, `### `, `- `, ``` fences, `code` and **bold**. */
export interface ScenarioText {
  title: string;
  /** One line for the scenario card. Inline `code` and **bold** only. */
  summary: string;
  story: string;
  goal: string;
  concepts: string;
  /** Progressive hints, gentlest first. */
  hints: string[];
  /** Why each solution step is done. Same length and order as `ScenarioDef.solution`. */
  steps: string[];
  /** Goal labels. Same length and order as `ScenarioDef.checks`. */
  checks: string[];
  wrapUp: string;
}

export interface ScenarioDef {
  /** Stable, kebab-case, unique. */
  id: string;
  level: 1 | 2 | 3;
  tags: string[];
  /** Builds the accident on top of the base project (3 commits; you and your teammate in sync with origin). */
  setup(sb: Sandbox): void;
  checks: Check[];
  solution: Step[];
  /** English is required; other languages fall back to English until translated. */
  text: { en: ScenarioText } & Partial<Record<Locale, ScenarioText>>;
}

/** Joins lines into one Markdown string (lets scenario text use backticks freely). */
export const md = (...lines: string[]) => lines.join('\n');

export function scenarioText(def: ScenarioDef, locale: Locale): ScenarioText {
  return def.text[locale] ?? def.text.en;
}

/** The scenario as the UI sees it, in one language. */
export function localizeMeta(def: ScenarioDef, locale: Locale): ScenarioMeta {
  const text = scenarioText(def, locale);
  return {
    id: def.id,
    level: def.level,
    tags: def.tags,
    title: text.title,
    summary: text.summary,
    story: text.story,
    goal: text.goal,
    concepts: text.concepts,
    hints: text.hints,
    solution: def.solution.map((step, i) => ({ ...step, why: text.steps[i] ?? '' })),
    wrapUp: text.wrapUp,
  };
}
