import { amendCommit } from './amend-commit.ts';
import { detachedHead } from './detached-head.ts';
import { mergeConflict } from './merge-conflict.ts';
import { pullConflict } from './pull-conflict.ts';
import { pushRejected } from './push-rejected.ts';
import { reflogRecover } from './reflog-recover.ts';
import { revertPushed } from './revert-pushed.ts';
import { stashPull } from './stash-pull.ts';
import type { ScenarioDef } from './types.ts';
import { unstageFile } from './unstage-file.ts';
import { wrongBranch } from './wrong-branch.ts';

/** Display order = recommended learning order. */
export const scenarios: ScenarioDef[] = [
  pushRejected,
  stashPull,
  unstageFile,
  amendCommit,
  mergeConflict,
  pullConflict,
  wrongBranch,
  revertPushed,
  detachedHead,
  reflogRecover,
];
