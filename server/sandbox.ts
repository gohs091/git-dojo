import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const PROJECT = 'shop-api';
/** Fake remote URL shown to the learner. `insteadOf` in the sandbox gitconfig maps it to a local bare repository. */
export const URL_BASE = 'https://git.example.com/team/';
export const BASE_DIR = path.join(fs.realpathSync(os.tmpdir()), 'git-dojo');

export const fwd = (p: string) => p.replace(/\\/g, '/');

export interface GitResult {
  code: number;
  out: string;
}

/** Initial project files shared by every scenario. */
export const BASE = {
  readme: `# shop-api

A small online shop backend API.

## Run

npm start
`,
  config: `module.exports = {
  port: 3000,
  dbHost: 'localhost',
  logLevel: 'info',
};
`,
  cart: `// Shopping cart
function addItem(cart, item) {
  cart.items.push(item);
  return cart;
}

function removeItem(cart, itemId) {
  cart.items = cart.items.filter((i) => i.id !== itemId);
  return cart;
}

module.exports = { addItem, removeItem };
`,
  discount: `const RATE = 0.1; // 10% off

function applyDiscount(price) {
  return price - price * RATE;
}

module.exports = { applyDiscount };
`,
  price: `function withTax(price) {
  return price * 1.1;
}

module.exports = { withTax };
`,
};

/** Acts as one person in one clone (used by setup scripts). */
export class Actor {
  sb: Sandbox;
  dir: string;
  ident: Record<string, string>;

  constructor(sb: Sandbox, dir: string, ident: Record<string, string>) {
    this.sb = sb;
    this.dir = dir;
    this.ident = ident;
  }

  git(...args: string[]): string {
    return this.sb.must(this.dir, args, { ...this.ident, ...this.sb.tick() });
  }

  write(file: string, content: string): void {
    const full = path.join(this.dir, file);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }

  /** Writes the files, commits them and returns the commit hash. */
  commit(message: string, files: Record<string, string> = {}): string {
    for (const [file, content] of Object.entries(files)) this.write(file, content);
    this.git('add', '-A');
    this.git('commit', '-m', message);
    return this.git('rev-parse', 'HEAD');
  }
}

/**
 * An isolated workspace for one scenario.
 *   root/gitconfig            Sandbox-only global config (separate from the user's real git config)
 *   root/remote/shop-api.git  Fake origin (bare)
 *   root/team/shop-api        The teammate's clone (hidden from the learner)
 *   root/home/shop-api        The learner's clone (~/shop-api in the terminal)
 */
export class Sandbox {
  root: string;
  home: string;
  project: string;
  remoteDir: string;
  remote: string;
  env: Record<string, string>;
  /** Values recorded during setup for checks and solutions (commit hashes, etc.). */
  state: Record<string, string> = {};
  me: Actor;
  mate: Actor;
  private clock = Date.parse('2026-11-09T09:00:00+09:00') / 1000;

  constructor(id: string) {
    this.root = path.join(BASE_DIR, id);
    this.home = path.join(this.root, 'home');
    this.project = path.join(this.home, PROJECT);
    this.remoteDir = path.join(this.root, 'remote');
    this.remote = path.join(this.remoteDir, `${PROJECT}.git`);
    const teamDir = path.join(this.root, 'team');
    for (const dir of [this.home, this.remoteDir, teamDir]) fs.mkdirSync(dir, { recursive: true });

    const gitconfig = path.join(this.root, 'gitconfig');
    fs.writeFileSync(
      gitconfig,
      [
        '[user]',
        '\tname = Kim Minjun',
        '\temail = minjun@example.com',
        '[init]',
        '\tdefaultBranch = main',
        '[core]',
        '\tpager = cat',
        '\tquotepath = false',
        '\tautocrlf = false',
        `[url "${fwd(this.remoteDir)}/"]`,
        `\tinsteadOf = ${URL_BASE}`,
        '',
      ].join('\n'),
    );

    this.env = {};
    for (const [k, v] of Object.entries(process.env)) {
      if (v !== undefined && !k.toUpperCase().startsWith('GIT_')) this.env[k] = v;
    }
    Object.assign(this.env, {
      GIT_CONFIG_GLOBAL: gitconfig,
      GIT_CONFIG_NOSYSTEM: '1',
      GIT_TERMINAL_PROMPT: '0',
      GIT_EDITOR: 'true',
      GIT_PAGER: 'cat',
      LC_ALL: 'C',
      LANG: 'C',
    });

    const url = `${URL_BASE}${PROJECT}.git`;
    this.must(this.remoteDir, ['init', '--bare', '-b', 'main', `${PROJECT}.git`]);

    this.must(teamDir, ['clone', url, PROJECT]);
    this.mate = new Actor(this, path.join(teamDir, PROJECT), {
      GIT_AUTHOR_NAME: 'Lee Jisoo',
      GIT_AUTHOR_EMAIL: 'jisoo@example.com',
      GIT_COMMITTER_NAME: 'Lee Jisoo',
      GIT_COMMITTER_EMAIL: 'jisoo@example.com',
    });
    this.mate.commit('Initial project setup', { 'README.md': BASE.readme, 'src/config.js': BASE.config });
    this.mate.git('push', '-u', 'origin', 'main');

    this.must(this.home, ['clone', url, PROJECT]);
    this.me = new Actor(this, this.project, {});
    this.me.commit('Add cart module', { 'src/cart.js': BASE.cart });
    this.me.git('push');

    this.mate.git('pull');
    this.mate.commit('Add discount and price modules', {
      'src/discount.js': BASE.discount,
      'src/price.js': BASE.price,
    });
    this.mate.git('push');
    this.me.git('pull');
    this.state.baseSha = this.me.git('rev-parse', 'HEAD');
  }

  /** Fixed commit dates, so every setup produces the same history (and hashes). */
  tick(): Record<string, string> {
    this.clock += 23 * 60;
    const date = `${this.clock} +0900`;
    return { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date };
  }

  git(cwd: string, args: string[], extraEnv: Record<string, string> = {}): GitResult {
    const r = spawnSync('git', args, {
      cwd,
      env: { ...this.env, ...extraEnv },
      encoding: 'utf8',
      windowsHide: true,
    });
    if (r.error) return { code: 127, out: String(r.error.message) };
    return { code: r.status ?? 1, out: (r.stdout ?? '') + (r.stderr ?? '') };
  }

  must(cwd: string, args: string[], extraEnv: Record<string, string> = {}): string {
    const r = this.git(cwd, args, extraEnv);
    if (r.code !== 0) throw new Error(`setup failed: git ${args.join(' ')}\n${r.out}`);
    return r.out.trim();
  }

  // ---- Helpers for goal checks ----

  rev(cwd: string, ref: string): string | null {
    const r = this.git(cwd, ['rev-parse', '--verify', '-q', `${ref}^{commit}`]);
    return r.code === 0 ? r.out.trim() : null;
  }

  localRev(ref: string): string | null {
    return this.rev(this.project, ref);
  }

  remoteRev(ref: string): string | null {
    return this.rev(this.remote, ref);
  }

  isAncestor(cwd: string, ancestor: string, descendant: string): boolean {
    return this.git(cwd, ['merge-base', '--is-ancestor', ancestor, descendant]).code === 0;
  }

  /** File contents at `ref:path`, or an empty string. */
  show(cwd: string, spec: string): string {
    const r = this.git(cwd, ['show', spec]);
    return r.code === 0 ? r.out : '';
  }

  readWork(file: string): string {
    try {
      return fs.readFileSync(path.join(this.project, file), 'utf8');
    } catch {
      return '';
    }
  }

  currentBranch(): string | null {
    const r = this.git(this.project, ['symbolic-ref', '--short', '-q', 'HEAD']);
    return r.code === 0 ? r.out.trim() : null;
  }

  /** Name of an in-progress operation (merge, rebase, ...), or null. */
  inProgress(): string | null {
    const gitDir = path.join(this.project, '.git');
    const has = (name: string) => fs.existsSync(path.join(gitDir, name));
    if (has('rebase-merge') || has('rebase-apply')) return 'REBASING';
    if (has('MERGE_HEAD')) return 'MERGING';
    if (has('CHERRY_PICK_HEAD')) return 'CHERRY-PICKING';
    if (has('REVERT_HEAD')) return 'REVERTING';
    return null;
  }

  isClean(): boolean {
    const r = this.git(this.project, ['status', '--porcelain']);
    return r.code === 0 && r.out.trim() === '' && this.inProgress() === null;
  }

  destroy(): void {
    fs.rmSync(this.root, { recursive: true, force: true, maxRetries: 3 });
  }
}

export function hasMarkers(text: string): boolean {
  return /^(<<<<<<<|=======|>>>>>>>)/m.test(text);
}
