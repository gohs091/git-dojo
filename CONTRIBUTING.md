# Contributing to Git Dojo

Thanks for helping people get better at Git. This guide covers the development setup, how to write and translate
scenarios, and what a good pull request looks like.

## Ways to contribute

- **Write a scenario.** This is the most valuable contribution. See [Writing a scenario](#writing-a-scenario).
- **Translate.** Git Dojo ships in English and Korean. See [Translating](#translating) to add a language or improve
  a translation.
- **Report confusing moments.** If a hint didn't help or a check rejected a valid solution, open an issue with the
  commands you typed.
- **Improve the UI**, the terminal emulation or the commit graph.

Look for issues labeled `good first issue` or `scenario-idea` if you're not sure where to start.

## Development setup

Requirements: Node.js 24+ (the server runs `.ts` files directly via Node's built-in type stripping) and Git.

```bash
npm install
npm run dev                     # server on :4174 + Vite on :5173, both with reload
npm test                        # verify every scenario
npm test -- merge-conflict      # verify only the given scenario ids
npm run typecheck               # tsc --noEmit
```

## Writing a scenario

A scenario is one file in `server/scenarios/` that exports a `ScenarioDef` (see `server/scenarios/types.ts`).
Register it by adding it to the list in `server/scenarios/index.ts`. The order of that list is the order learners see.

Every scenario starts from the same **base project** (`shop-api`) with three commits, where you and your
teammate are in sync with `origin/main`. Your `setup` creates the accident on top of it.

A scenario has two halves:

- **Behavior** (language-neutral): `setup`, `checks` and the `solution` commands.
- **Text** (per language): everything the learner reads, under `text.en`, `text.ko`, ...

Check labels and step explanations are matched **by position**: `text.<lang>.checks[i]` labels `checks[i]`, and
`text.<lang>.steps[i]` explains `solution[i]`. `npm test` fails if the lengths don't match.

```ts
import { md, type ScenarioDef } from './types.ts';

export const wrongBranch: ScenarioDef = {
  id: 'wrong-branch',            // stable, kebab-case, unique
  level: 2,                      // 1 = basics, 2 = real-world, 3 = rescue
  tags: ['branch', 'reset'],

  setup(sb) {
    // sb.me   = the learner's clone (~/shop-api)
    // sb.mate = the teammate's clone (hidden from the learner)
    sb.me.commit('Add coupon apply', { 'src/coupon.js': '...' });
    sb.me.commit('Add coupon validation', { 'src/coupon.js': '...' });
  },

  checks: [
    { test: (sb) => sb.show(sb.project, 'feature/coupon:src/coupon.js').includes('validateCoupon') },
    { test: (sb) => sb.localRev('main') === sb.state.baseSha },
  ],

  solution: [
    { cmd: 'git branch feature/coupon' },
    { cmd: 'git reset --hard origin/main' },
  ],

  text: {
    en: {
      title: 'Committed to main by mistake',
      summary: 'One line shown on the scenario card.',
      story: md('What happened, told as a short story.', '', 'Suggest a first command to look around.'),
      goal: 'What "fixed" means, stated precisely.',
      concepts: md('### The idea behind the fix', '...'),
      hints: ['Gentle nudge', 'More specific', 'Nearly the answer'],
      steps: ['Why step 1 (explain *why*, not just what)', 'Why step 2'],
      checks: ['feature/coupon has both coupon commits', 'Local main is back at origin/main'],
      wrapUp: md('Key takeaway, plus how to avoid this next time.'),
    },
    ko: { /* same shape, in Korean */ },
  },
};
```

`server/scenarios/wrong-branch.ts` is a complete, real example.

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
4. **Teach the why.** Every solution step has an explanation. `concepts` should explain the underlying model
   (refs, the index, merge bases…), not just list commands.
5. **Work without an editor.** Git runs with `GIT_EDITOR=true`, so avoid steps that need an interactive editor
   (for example plain `git rebase -i`) unless the scenario provides another way.
6. **One accident per scenario.** Keep it focused. A learner should finish it in 5 to 15 minutes.
7. **English is required.** A new scenario needs `text.en`. Other languages are welcome but optional: until a
   scenario is translated, it falls back to English.

## Translating

Git Dojo's text lives in three places:

| What | Where |
|------|-------|
| UI labels and buttons | `src/i18n.tsx` |
| Terminal and server messages | `server/messages.ts` |
| Scenario text | `text.<lang>` in each `server/scenarios/*.ts` |

Git's own output always stays in English (the sandbox runs Git with `LC_ALL=C`), so learners see the same messages
they'll search for online.

**To add a language** (for example Japanese, `ja`):

1. Add `'ja'` to `LOCALES` and its native name to `LOCALE_NAMES` in `shared/i18n.ts`.
2. Add a `ja` object to `src/i18n.tsx` and `server/messages.ts`. TypeScript will tell you if a string is missing.
3. Translate scenarios by adding `text.ja` to each scenario file. You can do this one scenario per pull request.
4. Run `npm test` and `npm run typecheck`, then check the UI with the language picker.

Translation tips:

- Keep everything inside backticks (commands, branch names, file names, Git output) unchanged.
- Keep the Markdown structure (`### `, `- `, code fences, **bold**) so the layout matches across languages.
- Translate meaning, not words. The tone is a friendly senior engineer explaining to a teammate.

## Pull request checklist

- [ ] `npm test` passes (all scenarios ✓)
- [ ] `npm run typecheck` passes
- [ ] New scenario is registered in `server/scenarios/index.ts` in a sensible position
- [ ] You solved the scenario yourself in the UI, including at least one solution *different* from the documented one
- [ ] UI changes include a screenshot in the PR description

Keep pull requests small and focused. Describe what changed and why. If you're proposing a large change, open an
issue first so we can agree on the approach.

## Releasing (maintainers)

1. Move the `Unreleased` entries in `CHANGELOG.md` under a new version heading.
2. `npm version <x.y.z> --no-git-tag-version`, commit, then tag and push:
   `git tag -a vX.Y.Z -m "Git Dojo vX.Y.Z" && git push origin master vX.Y.Z`.
3. The **Release** workflow checks that the tag matches `package.json`, then publishes
   `ghcr.io/gohs091/git-dojo` (amd64 + arm64) and the `git-dojo` npm package with provenance.
   npm publishing uses [trusted publishing](https://docs.npmjs.com/trusted-publishers), so no token is stored in the repository.
4. Create the GitHub release from the changelog entry.

Before tagging, you can check the package locally: `npm pack`, install the tarball in an empty folder,
run `npx git-dojo --no-open`, and run `npm run smoke` against it.

## Reporting security issues

The server executes user input with real Git and must only run on `127.0.0.1`. If you find a way to reach it from
another origin or machine, please report it privately (see [SECURITY.md](SECURITY.md)) instead of opening a public
issue.
