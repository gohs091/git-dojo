# Git Dojo

[![CI](https://github.com/gohs091/git-dojo/actions/workflows/ci.yml/badge.svg)](https://github.com/gohs091/git-dojo/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/git-dojo)](https://www.npmjs.com/package/git-dojo)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**English** | [한국어](README.ko.md)

**Practice recovering from real-world Git accidents, using real Git in a safe sandbox.**

Most Git tutorials teach commands. Git Dojo teaches the moments when things go wrong in a team:
a rejected push, your first merge conflict, commits made on the wrong branch, work that seems to vanish after
`reset --hard`. Each scenario rebuilds the accident in a throwaway repository with a teammate and a remote.
You fix it from a browser-based terminal while the commit graph updates live.

![Resolving a merge conflict in Git Dojo: guide on the left, real git output and the conflict editor in the middle, goals and live local/remote commit graphs on the right](docs/images/merge-conflict.png)

> **Languages:** English and 한국어 (Korean). Switch any time with the language picker. Want Git Dojo in your
> language? See [Translating](CONTRIBUTING.md#translating). Git's own output always stays in English, so what you
> see matches what you'll search for online.

## Why Git Dojo

- **Real Git, not a simulation.** Your commands run against the actual `git` binary, so the output,
  error messages and edge cases are the ones you'll see at work.
- **Results are checked, not keystrokes.** Goals are verified by inspecting repository state, so any
  valid solution passes, not only the one in the answer key.
- **A teammate and a remote are already set up.** Every scenario has a bare "origin" and a teammate's clone,
  so collaboration problems (diverged history, conflicts on pull) happen for real.
- **See local and remote side by side.** Two live commit graphs show what your commands just did to `HEAD`,
  branches and `origin`.
- **Built-in editor** for resolving conflict markers without leaving the page.
- **Guided learning:** story, concepts, progressive hints and a step-by-step solution that explains *why*.
- **Deterministic and offline.** Setups use fixed timestamps, so they produce the same history (and hashes)
  every time. No network access is needed.

## Scenarios

<img src="docs/images/scenarios.png" alt="Scenario list with eight scenarios grouped by difficulty" width="720">

| # | Scenario | Level | Topics |
|---|----------|:-----:|--------|
| 1 | Push rejected: a teammate pushed first | ★ | `push` `pull` `rebase` |
| 2 | Can't pull with uncommitted changes | ★ | `pull` `stash` |
| 3 | Staged a file you didn't mean to | ★ | `add` `restore` |
| 4 | Forgot a file in your last commit | ★ | `commit` `amend` |
| 5 | Your first merge conflict | ★★ | `merge` `conflict` |
| 6 | Conflict while pulling | ★★ | `push` `pull` `conflict` |
| 7 | Committed to `main` by mistake | ★★ | `branch` `reset` |
| 8 | Undo a commit that's already pushed | ★★ | `revert` `reset` `push` |
| 9 | Committed in detached HEAD | ★★★ | `checkout` `branch` `merge` |
| 10 | Commits gone after `reset --hard` | ★★★ | `reset` `reflog` |

Want a scenario that isn't here? [Open an issue](../../issues) or [write one](CONTRIBUTING.md#writing-a-scenario).
Most scenarios take about 100 lines of TypeScript.

## Quick start

### With Node.js (22+) and Git

```bash
npx git-dojo
```

This starts the dojo on http://localhost:4174 and opens your browser. Options: `--port <n>`, `--no-open`, `--help`.

### With Docker (Git included)

```bash
docker run --rm -p 127.0.0.1:4174:4174 ghcr.io/gohs091/git-dojo
```

Then open http://localhost:4174. Keep the `127.0.0.1:` prefix: it publishes the port to your machine only
(see [Security](#security)).

### From source

Requirements: **Node.js 24+** and **Git**.

```bash
git clone https://github.com/gohs091/git-dojo.git
cd git-dojo
npm install
npm run dev        # http://localhost:5173, with reload
```

`npm run build && npm start` serves the production build from a single server on http://localhost:4174.

### Terminal commands

The in-browser terminal runs `git` as-is plus a small set of shell built-ins:

| Command | Description |
|---------|-------------|
| `git ...` | Real Git |
| `ls [-a]`, `cat`, `cd`, `pwd` | Browse files |
| `code <file>` (also `vi`, `vim`, `nano`) | Open the file in the built-in editor |
| `echo text > file`, `>>` | Write or append to a file |
| `touch`, `mkdir`, `rm`, `mv` | Manage files |
| `&&`, `;` | Chain commands |
| `clear`, `help` | Utilities |

No editor window can open, so Git runs with `GIT_EDITOR=true`: merge and revert messages are accepted as-is,
and `git commit` needs `-m`.

## How it works

```
Browser (React + Vite)                 Local Node server (127.0.0.1 only)
┌──────────────────────────┐  HTTP   ┌──────────────────────────────────────────────┐
│ Guide │ Terminal │ Graph │ ──────▶ │ Session ─ parses the line, runs git/built-ins│
│       │  Editor  │ Goals │ ◀────── │ Sandbox ─ temp dir per scenario:             │
└──────────────────────────┘  view   │   remote/shop-api.git   bare "origin"        │
                                     │   team/shop-api         teammate's clone     │
                                     │   home/shop-api         your clone (~)       │
                                     │   gitconfig             isolated from yours  │
                                     └──────────────────────────────────────────────┘
```

- Each scenario gets its own temp directory with a dedicated `gitconfig` (`GIT_CONFIG_GLOBAL`,
  `GIT_CONFIG_NOSYSTEM`). Your real Git settings and credentials are never read or changed.
- The remote shows as `https://git.example.com/team/shop-api.git`, but `url.<base>.insteadOf` maps it
  to the local bare repository.
- After every command the server recomputes the view: current branch, in-progress operation
  (merge/rebase/…), goal checks and both commit graphs.

### Project layout

```
bin/git-dojo.js     CLI entry point (npx git-dojo)
server/
  app.ts            HTTP API + static file server
  index.ts          Development entry point (npm start)
  sandbox.ts        Builds the isolated repos and shared base project
  session.ts        Command execution, file access, view computation
  shell.ts          Minimal shell parser (quotes, &&, ;, >, >>)
  messages.ts       Terminal and server messages, per language
  scenarios/        One file per scenario (behavior + text per language) + index.ts (display order)
  test.ts           Verifies every scenario end to end
shared/
  types.ts          Types shared by server and UI
  i18n.ts           Supported languages
src/                React UI (App, Guide, Terminal, Editor)
  i18n.tsx          UI strings, per language, and the language picker
scripts/smoke.js    End-to-end check against a running server (used by CI for the npm package and Docker image)
```

`npm run build` produces `dist/` (the UI) and `lib/` (the server compiled to JavaScript). The npm package and the
Docker image ship only those two folders plus `bin/`, with no runtime dependencies.

## Testing

```bash
npm test           # builds every scenario with real git and replays its solution
npm run typecheck
```

For each scenario, `npm test` checks that:

1. the goals are **not** met right after setup,
2. replaying the documented solution meets **all** goals, and
3. steps marked as "this should fail" really fail.

## Security

Git Dojo executes what you type. Git itself can run arbitrary programs (aliases, hooks, `core.*` settings),
so **the sandbox is not a security boundary**. It only keeps scenarios separate from your real repositories
and config. For that reason:

- the server binds to `127.0.0.1` and rejects requests whose `Host` or `Origin` is not local;
- **do not expose it to a network or host it publicly** in its current form.

The Docker image has to listen on all interfaces *inside* the container, so it's up to the port mapping to keep it
private. Always publish it as `-p 127.0.0.1:4174:4174`. A plain `-p 4174:4174` makes it reachable from your
network. Running in a container does limit what a command can reach to the container itself.

A hosted, multi-user version would need real isolation (containers or micro-VMs). It's on the
[roadmap](ROADMAP.md).

## Contributing

New scenarios, translations, bug reports and UX ideas are all welcome. See [CONTRIBUTING.md](CONTRIBUTING.md)
for the scenario format and development workflow, and [ROADMAP.md](ROADMAP.md) for what's planned.

## Vision

Git Dojo is the first part of a planned series of "break it, then fix it" terminal dojos:
**Git → Docker → Kubernetes → AWS**.

## License

[MIT](LICENSE)
