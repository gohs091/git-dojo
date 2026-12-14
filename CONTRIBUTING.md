# Contributing to Git Dojo

Thanks for helping people get better at Git. This guide covers the development setup, how to write a scenario,
and what a good pull request looks like.

## Ways to contribute

- **Write a scenario.** This is the most valuable contribution. See [Writing a scenario](#writing-a-scenario).
- **Translate.** The UI and scenarios are currently Korean-only. See [ROADMAP.md](ROADMAP.md) for the i18n plan.
- **Report confusing moments.** If a hint didn't help or a check rejected a valid solution, open an issue with the
  commands you typed.
- **Improve the UI**, the terminal emulation or the commit graph.

Look for issues labeled `good first issue` or `scenario-idea` if you're not sure where to start.

## Development setup

Requirements: Node.js 24+ (the server runs `.ts` files directly via Node's built-in type stripping) and Git.

```bash
npm install
npm run dev         # server on :4174 + Vite on :5173, both with reload
npm test            # verify every scenario
npm run typecheck   # tsc --noEmit
```

## Writing a scenario

A scenario is one file in `server/scenarios/` that exports a `ScenarioDef`. It's registered by adding it to
the list in `server/scenarios/index.ts`, and the order of that list is the order learners see.

Every scenario starts from the same **base project** (`shop-api`) with three commits, where you and your
teammate are in sync with `origin/main`. Your `setup` creates the accident on top of it.

```ts
import { md, type ScenarioDef } from './types.ts';

export const wrongBranch: ScenarioDef = {
  meta: {
    id: 'wrong-branch',                 // stable, kebab-case, unique
    title: 'Committed to main by mistake',
    level: 2,                           // 1 = beginner, 3 = advanced
    tags: ['branch', 'reset'],
    summary: 'One line shown on the scenario card.',
    story: md('What happened, told as a short story.', '', 'Suggest a first command to look around.'),
    goal: 'What "fixed" means, stated precisely.',
    concepts: md('### The idea behind the fix', '...'),
    hints: ['Gentle nudge', 'More specific', 'Nearly the answer'],
    solution: [
      { cmd: 'git branch feature/coupon', why: 'Explain *why*, not just what.' },
      { cmd: 'git reset --hard origin/main', why: '...' },
      { cmd: 'git switch feature/coupon', why: '...' },
    ],
    wrapUp: md('Key takeaway, plus how to avoid this next time.'),
  },

  setup(sb) {
    // sb.me   = the learner's clone (~/shop-api)
    // sb.mate = the teammate's clone (invisible to the learner)
    sb.me.commit('Add coupon apply', { 'src/coupon.js': '...' });
    sb.me.commit('Add coupon validation', { 'src/coupon.js': '...' });
  },

  checks: [
    {
      label: 'feature/coupon has both coupon commits',
      test: (sb) => sb.show(sb.project, 'feature/coupon:src/coupon.js').includes('validateCoupon'),
    },
    {
      label: 'local main is back at origin/main',
      test: (sb) => sb.localRev('main') === sb.state.baseSha,
    },
  ],
};
```

### Useful sandbox helpers

| Helper | Purpose |
|--------|---------|
| `sb.me` / `sb.mate` | Actors with `.commit(message, files)`, `.write(file, content)` and `.git(...args)` |
| `sb.state` | Values recorded during setup (e.g. commit hashes) for checks and solutions. `baseSha` is the base project's tip. |
| `sb.localRev(ref)`, `sb.remoteRev(ref)`, `sb.isAncestor(dir, a, b)` | Resolve and compare commits |
| `sb.currentBranch()`, `sb.inProgress()`, `sb.isClean()` | Learner's checkout state (branch, merge/rebase in progress, clean tree) |
| `sb.show(dir, 'ref:path')`, `sb.readWork(file)` | File contents at a commit, or in the working tree |

See `server/sandbox.ts` for the full list.

### Scenario rules

1. **Check outcomes, not commands.** A check should pass for *any* correct fix. Don't test whether the learner
   ran a specific command; test the resulting branches, files and history.
2. **Keep setups deterministic.** Use `sb.me` / `sb.mate` so commits get fixed timestamps. Don't use
   `Date.now()`, random data or the network.
3. **The solution must be runnable.** `npm test` replays it. Use `run` when the displayed command differs from
   what the test should execute (`{{key}}` is replaced with `sb.state[key]`), `edit` for editor steps, and
   `expectFail: true` for steps that are *meant* to show an error.
4. **Teach the why.** Every solution step has a `why`. `concepts` should explain the underlying model
   (refs, the index, merge bases…), not just list commands.
5. **Work without an editor.** Git runs with `GIT_EDITOR=true`, so avoid steps that need an interactive editor
   (for example plain `git rebase -i`) unless the scenario provides another way.
6. **One accident per scenario.** Keep it focused. A learner should finish it in 5 to 15 minutes.

## Pull request checklist

- [ ] `npm test` passes (all scenarios ✓)
- [ ] `npm run typecheck` passes
- [ ] New scenario is registered in `server/scenarios/index.ts` in a sensible position
- [ ] You solved the scenario yourself in the UI, including at least one solution *different* from the documented one
- [ ] UI changes include a screenshot in the PR description

Keep pull requests small and focused. Describe what changed and why. If you're proposing a large change, open an
issue first so we can agree on the approach.

## Reporting security issues

The server executes user input with real Git and must only run on `127.0.0.1`. If you find a way to reach it from
another origin or machine, please report it privately to the maintainer instead of opening a public issue.
