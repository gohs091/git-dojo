# Security Policy

## Threat model

Git Dojo runs what the learner types using the real `git` binary. Git can execute arbitrary programs (aliases,
hooks, `core.*` settings), so the scenario sandbox is **not** a security boundary. It only keeps scenarios
separate from your real repositories and Git configuration.

The server is designed to be used **only by a browser on the same machine**:

- it listens on `127.0.0.1`, and
- it rejects requests whose `Host` or `Origin` header is not `localhost`, `127.0.0.1` or `[::1]`.

Running Git Dojo on a shared or public host is unsupported.

## What counts as a vulnerability

Examples we want to hear about:

- reaching the API from another machine, or from a web page on another origin (DNS rebinding, CSRF, CORS bypasses);
- a scenario or the sandbox reading or modifying files outside its temp directory **without** the learner typing
  commands that do so;
- the sandbox reading or changing the user's real Git config or credentials.

Commands the learner types themselves that affect their own machine (e.g. a Git alias that runs a program) are
expected behavior for a local tool and are not vulnerabilities.

## Reporting

Please report privately via **[GitHub Security Advisories](https://github.com/gohs091/git-dojo/security/advisories/new)**
(the *Security* tab → *Report a vulnerability*). Don't open a public issue.

Include steps to reproduce, the affected version or commit, and your OS, Node.js and Git versions. You can expect
an initial response within 7 days.

## Supported versions

Only the latest release on the default branch receives security fixes.
