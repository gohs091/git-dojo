# Changelog

All notable changes to this project are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/gohs091/git-dojo/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/gohs091/git-dojo/releases/tag/v0.1.0
