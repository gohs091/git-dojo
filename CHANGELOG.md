# Changelog

All notable changes to this project are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Scenario **Staged a file you didn't mean to** (`restore --staged`): commit only the real fix and keep a local
  debug setting out of the commit.
- Scenario **Forgot a file in your last commit** (`commit --amend`): add the missing file and fix a typo in the
  message without making an extra commit.

### Fixed

- Inline code inside bold scenario text (for example in *Your push was rejected*) showed raw backticks.
- Scenario card summaries now render inline code.

## [0.3.0] - 2026-12-14

Run Git Dojo with one command: `npx git-dojo`, or with Docker.

### Added

- `npx git-dojo`: run Git Dojo without cloning. Options: `--port`, `--host`, `--no-open`, `--help`, `--version`.
  It checks that Git is installed and suggests another port if the default one is taken.
- Docker image with Git included: `docker run --rm -p 127.0.0.1:4174:4174 ghcr.io/gohs091/git-dojo` (amd64 and arm64).
- Release workflow: pushing a version tag publishes the Docker image to GHCR and the npm package with provenance.
- CI installs the packed npm package (Node 22, Linux and Windows) and runs the Docker image, then smoke-tests both.

### Changed

- The server is compiled to JavaScript in `lib/` for distribution. The UI is prebuilt, so the published package
  has no runtime dependencies.
- `HOST` environment variable (or `--host`) sets the listen address. The default is still `127.0.0.1`.

## [0.2.0] - 2026-12-14

Git Dojo now speaks English as well as Korean.

### Added

- English translation of the whole app: UI, terminal and server messages, and all eight scenarios.
- Language picker (English / 한국어). The default follows the browser language, and the choice is remembered.
  Switching languages keeps the current scenario's progress.
- `npm test -- <id>...` runs only the given scenarios, and `npm test` now checks that every translation has one
  explanation per solution step and one label per goal.

### Changed

- Scenario format: behavior (`setup`, `checks`, `solution`) is separate from per-language text (`text.en`,
  `text.ko`). English is required; untranslated languages fall back to English.
- The sandbox's base project (`shop-api`) now uses English comments and README.
- Code comments are in English.

## [0.1.0] - 2026-12-14

First public release.

### Added

- Eight scenarios, each rebuilt with real Git in an isolated sandbox (bare remote, teammate's clone, learner's clone):
  push rejected, pull blocked by local changes, first merge conflict, conflict while pulling, committed to `main`
  by mistake, reverting a pushed commit, commits made in detached HEAD, and recovering from `reset --hard` with
  `reflog`.
- Browser UI: guide (story, concepts, progressive hints, explained solution), terminal with command history,
  built-in editor for conflict markers, goal checklist, and live local/remote commit graphs.
- State-based goal checks that accept any valid solution.
- Deterministic scenario setup (fixed timestamps), fully offline.
- Local-only server: binds to `127.0.0.1` and rejects non-local `Host`/`Origin` headers.
- `npm test`, which replays every scenario's documented solution with real Git.
- CI on Ubuntu, macOS and Windows; issue forms, PR template, contributing guide, roadmap and security policy.
- MIT license.

[Unreleased]: https://github.com/gohs091/git-dojo/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/gohs091/git-dojo/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/gohs091/git-dojo/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/gohs091/git-dojo/releases/tag/v0.1.0
