import type { ScenarioMeta } from '../../shared/types.ts';
import type { Sandbox } from '../sandbox.ts';

export interface Check {
  label: string;
  test(sb: Sandbox): boolean;
}

export interface ScenarioDef {
  meta: ScenarioMeta;
  /** 기본 프로젝트(3개 커밋, 나와 동료가 동기화된 상태) 위에 문제 상황을 만든다 */
  setup(sb: Sandbox): void;
  checks: Check[];
}

/** 여러 줄을 하나의 마크다운 문자열로 (본문에 백틱을 편하게 쓰기 위한 헬퍼) */
export const md = (...lines: string[]) => lines.join('\n');
