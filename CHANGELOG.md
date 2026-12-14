# Changelog

All notable changes to this project are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/gohs091/git-dojo/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/gohs091/git-dojo/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/gohs091/git-dojo/releases/tag/v0.1.0
