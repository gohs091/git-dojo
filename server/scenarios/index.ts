import { detachedHead } from './detached-head.ts';
import { mergeConflict } from './merge-conflict.ts';
import { pullConflict } from './pull-conflict.ts';
import { pushRejected } from './push-rejected.ts';
import { reflogRecover } from './reflog-recover.ts';
import { revertPushed } from './revert-pushed.ts';
import { stashPull } from './stash-pull.ts';
import type { ScenarioDef } from './types.ts';
import { wrongBranch } from './wrong-branch.ts';

/** 화면에 보이는 순서 = 추천 학습 순서 */
export const scenarios: ScenarioDef[] = [
  pushRejected,
  stashPull,
  mergeConflict,
  pullConflict,
  wrongBranch,
  revertPushed,
  detachedHead,
  reflogRecover,
];
