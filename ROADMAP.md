# Roadmap

This is a living plan. Items marked 🟢 are good first issues. If you want to pick something up, comment on the
matching issue (or open one) so work isn't duplicated.

## Phase 0: Open-source foundations

Make the project easy to trust, find and contribute to.

- [x] Add a `LICENSE` (MIT)
- [x] Rename the repository to `git-dojo` and detach it from its unrelated fork network
- [ ] Repository description, topics (`git`, `learning`, `education`, `terminal`, `sandbox`) and social preview image
- [x] Screenshots in the README
- [ ] Short demo GIF
- [x] CI with GitHub Actions: `npm run typecheck` + `npm test` on Linux, macOS and Windows
- [x] Issue templates (bug, scenario idea, feature), PR template, `SECURITY.md`
- [ ] `CODE_OF_CONDUCT.md`
- [x] Tag `v0.1.0` and start a `CHANGELOG.md`
- [ ] Automate releases

## Phase 1: Reach learners worldwide

- [x] **Internationalization.** UI strings, server messages and scenario text are per language. Ships
      **English** and **Korean**, picks the default from the browser language, and has a switcher in the UI.
- [x] Translate each existing scenario to English
- [ ] 🟢 More languages (Japanese, Chinese, Spanish, ...). See [Translating](CONTRIBUTING.md#translating)
- [ ] **One-command install:** publish to npm so `npx git-dojo` starts the server and opens the browser.
      Node won't strip types inside `node_modules`, so this needs a compile step for `server/`.
- [ ] **Docker image** (`docker run -p 4174:4174 git-dojo`). Needs a configurable bind address inside the
      container while keeping the localhost `Host`/`Origin` checks.
- [ ] Prerequisite check on startup (Git present, version, Node version) with a friendly message

## Phase 2: More scenarios

Each of these is a self-contained contribution (see [CONTRIBUTING.md](CONTRIBUTING.md#writing-a-scenario)).

| Scenario | Level | Topics |
|----------|:-----:|--------|
| 🟢 Forgot a file in the last commit / typo in the message | ★ | `commit --amend` |
| 🟢 Staged the wrong file | ★ | `restore --staged` |
| 🟢 `.gitignore` doesn't ignore an already tracked file | ★ | `rm --cached` |
| 🟢 Deleted a branch that wasn't merged | ★★ | `branch -D`, `reflog` |
| Rebase stopped with a conflict | ★★ | `rebase --continue/--abort` |
| Ship one hotfix to a release branch | ★★ | `cherry-pick` |
| Squash messy commits before a PR | ★★ | `rebase -i` (scripted via `GIT_SEQUENCE_EDITOR`) |
| Committed a secret (not yet pushed / already pushed) | ★★★ | `reset`, history rewrite, rotate credentials |
| A teammate force-pushed over your work | ★★★ | `reflog`, `push --force-with-lease` |
| Find the commit that introduced a bug | ★★★ | `bisect` |
| Merge vs. rebase: same situation, two outcomes | ★★ | `merge`, `rebase` |

Also:

- [ ] Filter and search scenarios by level and tag
- [ ] Scenario "tracks" (for example *Your first week on a team*, *Undoing things*, *History surgery*)

## Phase 3: Better learning experience

- [ ] **Graphical commit graph.** Render an SVG graph instead of `git log --graph` text, and animate moving refs
      so the effect of `reset`, `rebase` and `merge` is visible
- [ ] Contextual explanations: recognize common Git errors (`non-fast-forward`, `would be overwritten`,
      `CONFLICT`) and explain them inline
- [ ] Terminal polish: tab completion for branches and files, `Ctrl+R` history search, better ANSI support
- [ ] Challenge mode: no hints, with an optional "fewest commands" score
- [ ] Export / import progress; a summary of completed scenarios and concepts
- [ ] Accessibility pass (keyboard navigation, screen reader labels, contrast) and a usable mobile layout
- [ ] 🟢 Unit tests for the shell parser (`server/shell.ts`) and end-to-end UI tests (Playwright)

## Phase 4: Teams, classrooms and hosting

- [ ] **Scenario packs:** load scenarios from an external folder or npm package so teams can write their own
      (for example, their actual branching workflow)
- [ ] A declarative scenario format (YAML/JSON) for authors who don't write TypeScript
- [ ] Instructor mode: assign a track and see which goals learners completed
- [ ] **Hosted demo with real isolation.** Run each session in a short-lived container or micro-VM with
      resource and time limits, no network and no shared filesystem. Until then the server stays local-only
      (see [Security](README.md#security)).

## Beyond Git

The long-term plan is a series of "break it, then fix it" dojos sharing the same engine:
**Git → Docker → Kubernetes → AWS**. The sandbox/scenario/check model is meant to carry over. Generalizing
it is a later goal and shouldn't block anything above.
