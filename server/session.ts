import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Locale } from '../shared/i18n.ts';
import type { FileEntry, View } from '../shared/types.ts';
import { messages, type ServerMessages } from './messages.ts';
import { fwd, Sandbox, URL_BASE } from './sandbox.ts';
import { scenarioText, type ScenarioDef } from './scenarios/types.ts';
import { parse, ShellSyntaxError, type Command } from './shell.ts';

interface RunResult {
  out: string;
  code: number;
  clear?: boolean;
  openFile?: string;
}

const EDITORS = new Set(['code', 'vi', 'vim', 'nano', 'notepad', 'edit', 'open']);

export class Session {
  id: string;
  def: ScenarioDef;
  sb: Sandbox;
  cwd: string;
  /** Language for messages and goal labels. The UI can change it mid-session. */
  locale: Locale;

  constructor(def: ScenarioDef, locale: Locale) {
    this.id = randomUUID();
    this.def = def;
    this.locale = locale;
    this.sb = new Sandbox(this.id);
    try {
      def.setup(this.sb);
    } catch (e) {
      this.sb.destroy();
      throw e;
    }
    this.cwd = this.sb.project;
  }

  private get t(): ServerMessages {
    return messages(this.locale);
  }

  destroy(): void {
    this.sb.destroy();
  }

  // ---- Running commands ----

  async exec(line: string): Promise<RunResult> {
    let commands: Command[];
    try {
      commands = parse(line);
    } catch (e) {
      const msg = e instanceof ShellSyntaxError ? this.t.shell[e.reason] : (e as Error).message;
      return { out: `${msg}\n`, code: 2 };
    }
    const total: RunResult = { out: '', code: 0 };
    for (const command of commands) {
      if (command.join === '&&' && total.code !== 0) break;
      const r = await this.runOne(command);
      total.code = r.code;
      if (r.clear) {
        total.out = '';
        total.clear = true;
      }
      if (r.openFile) total.openFile = r.openFile;
      if (command.redirect && r.code === 0) {
        try {
          const target = this.resolve(command.redirect.target);
          fs.mkdirSync(path.dirname(target), { recursive: true });
          if (command.redirect.append) fs.appendFileSync(target, r.out);
          else fs.writeFileSync(target, r.out);
        } catch (e) {
          total.out += `${(e as Error).message}\n`;
          total.code = 1;
        }
      } else {
        total.out += r.out;
      }
    }
    total.out = this.sanitize(total.out);
    return total;
  }

  private async runOne({ words }: Command): Promise<RunResult> {
    const [name, ...args] = words;
    try {
      if (name === 'git') return await this.runGit(args);
      if (EDITORS.has(name)) return this.openEditor(args);
      switch (name) {
        case 'help':
          return { out: this.t.help, code: 0 };
        case 'clear':
        case 'cls':
          return { out: '', code: 0, clear: true };
        case 'pwd':
          return { out: `${this.displayCwd()}\n`, code: 0 };
        case 'cd':
          return this.cd(args[0]);
        case 'ls':
        case 'dir':
          return this.ls(args);
        case 'cat':
        case 'type':
          return this.cat(args);
        case 'echo':
          return { out: `${args.join(' ')}\n`, code: 0 };
        case 'touch':
          for (const a of args) fs.closeSync(fs.openSync(this.resolve(a), 'a'));
          return { out: '', code: 0 };
        case 'mkdir':
          for (const a of args.filter((x) => !x.startsWith('-'))) fs.mkdirSync(this.resolve(a), { recursive: true });
          return { out: '', code: 0 };
        case 'rm': {
          const recursive = args.some((a) => /^-.*r/i.test(a));
          for (const a of args.filter((x) => !x.startsWith('-'))) {
            const target = this.resolve(a);
            if (target === this.sb.home) throw new Error(this.t.rmHome);
            fs.rmSync(target, { recursive, force: args.some((x) => /^-.*f/.test(x)), maxRetries: 3 });
          }
          return { out: '', code: 0 };
        }
        case 'mv':
          if (args.length !== 2) throw new Error(this.t.mvUsage);
          fs.renameSync(this.resolve(args[0]), this.resolve(args[1]));
          return { out: '', code: 0 };
        default:
          return { out: this.t.commandNotFound(name), code: 127 };
      }
    } catch (e) {
      const err = e as NodeJS.ErrnoException;
      const msg =
        err.code === 'ENOENT'
          ? `${name}: No such file or directory`
          : err.code === 'EISDIR' || err.code === 'EPERM'
            ? this.t.isDirectory(name)
            : err.message;
      return { out: `${msg}\n`, code: 1 };
    }
  }

  private runGit(args: string[]): Promise<RunResult> {
    return new Promise((resolve) => {
      const child = spawn('git', ['-c', 'color.ui=always', ...args], {
        cwd: this.cwd,
        env: this.sb.env,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      });
      let out = '';
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        child.kill();
      }, 20_000);
      child.stdout.setEncoding('utf8').on('data', (d: string) => (out += d));
      child.stderr.setEncoding('utf8').on('data', (d: string) => (out += d));
      child.on('error', (e) => {
        clearTimeout(timer);
        resolve({ out: this.t.gitNotFound(e.message), code: 127 });
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (timedOut) out += this.t.timedOut;
        if (out.includes('Aborting commit due to empty commit message')) out += this.t.noEditor;
        resolve({ out, code: timedOut ? 124 : (code ?? 1) });
      });
    });
  }

  private openEditor(args: string[]): RunResult {
    const target = args.find((a) => !a.startsWith('-'));
    if (!target || target === '.') return { out: this.t.editorNoFile, code: 1 };
    const rel = this.projectRelative(this.resolve(target));
    return { out: this.t.editorOpened(rel), code: 0, openFile: rel };
  }

  private cd(target: string | undefined): RunResult {
    const dest = this.resolve(target ?? '~');
    if (!fs.statSync(dest).isDirectory()) return { out: `cd: ${target}: Not a directory\n`, code: 1 };
    this.cwd = dest;
    return { out: '', code: 0 };
  }

  private ls(args: string[]): RunResult {
    const all = args.some((a) => /^-.*a/.test(a));
    const targets = args.filter((a) => !a.startsWith('-'));
    const dir = this.resolve(targets[0] ?? '.');
    if (!fs.statSync(dir).isDirectory()) return { out: `${targets[0]}\n`, code: 0 };
    const names = fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((e) => all || !e.name.startsWith('.'))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((e) => (e.isDirectory() ? `\x1b[1;34m${e.name}/\x1b[m` : e.name));
    return { out: names.length ? `${names.join('  ')}\n` : '', code: 0 };
  }

  private cat(args: string[]): RunResult {
    if (!args.length) return { out: `${this.t.catUsage}\n`, code: 1 };
    let out = '';
    for (const a of args) {
      const text = fs.readFileSync(this.resolve(a), 'utf8');
      out += text.endsWith('\n') || text === '' ? text : `${text}\n`;
    }
    return { out, code: 0 };
  }

  // ---- Paths ----

  /** Resolves a path the learner typed. Nothing outside the sandbox home folder is reachable. */
  private resolve(p: string): string {
    const expanded = p === '~' ? this.sb.home : p.startsWith('~/') ? path.join(this.sb.home, p.slice(2)) : p;
    const full = path.resolve(this.cwd, expanded);
    if (full !== this.sb.home && !full.startsWith(this.sb.home + path.sep)) {
      throw new Error(this.t.outsideHome);
    }
    return full;
  }

  private projectRelative(full: string): string {
    const rel = path.relative(this.sb.project, full);
    if (rel.startsWith('..') || path.isAbsolute(rel) || rel === '') {
      throw new Error(this.t.outsideProject);
    }
    return fwd(rel);
  }

  private projectPath(rel: string): string {
    const full = path.resolve(this.sb.project, rel);
    this.projectRelative(full);
    if (fwd(path.relative(this.sb.project, full)).split('/')[0] === '.git') {
      throw new Error(this.t.gitDirNotEditable);
    }
    return full;
  }

  private displayCwd(): string {
    const rel = fwd(path.relative(this.sb.home, this.cwd));
    return rel ? `~/${rel}` : '~';
  }

  /** Replaces real temp-folder paths with the fake remote URL and ~. */
  private sanitize(out: string): string {
    // Output that redraws a line with \r (progress meters) keeps only its final state.
    out = out.replace(/\r\n/g, '\n').replace(/[^\n]*\r/g, '');
    const pairs: [string, string][] = [
      [`${this.sb.remoteDir}${path.sep}`, URL_BASE],
      [this.sb.home, '~'],
    ];
    for (const [abs, shown] of pairs) {
      out = out.split(fwd(abs)).join(shown).split(abs).join(shown);
    }
    return out;
  }

  // ---- File access for the editor ----

  readFile(rel: string): string {
    const full = this.projectPath(rel);
    return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
  }

  writeFile(rel: string, content: string): void {
    const full = this.projectPath(rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }

  // ---- Screen state ----

  view(): View {
    const sb = this.sb;
    const hasRepo = fs.existsSync(path.join(sb.project, '.git'));
    const inRepo = hasRepo && (this.cwd === sb.project || this.cwd.startsWith(sb.project + path.sep));

    let branch: string | null = null;
    if (inRepo) {
      branch = sb.currentBranch();
      if (!branch) {
        const short = sb.git(sb.project, ['rev-parse', '--short', 'HEAD']);
        branch = short.code === 0 ? `(${short.out.trim()}...)` : null;
      }
    }

    const labels = scenarioText(this.def, this.locale).checks;
    const checks = this.def.checks.map((c, i) => {
      let done = false;
      try {
        done = hasRepo && c.test(sb);
      } catch {
        done = false;
      }
      return { label: labels[i] ?? '', done };
    });

    const graph = (cwd: string) => {
      const r = sb.git(cwd, ['-c', 'color.ui=always', 'log', '--graph', '--all', '--oneline', '--decorate', '-n', '30']);
      return r.code === 0 ? r.out : '';
    };

    return {
      cwd: this.displayCwd(),
      branch,
      state: inRepo ? sb.inProgress() : null,
      checks,
      solved: checks.every((c) => c.done),
      graphLocal: hasRepo ? graph(sb.project) : '',
      graphRemote: graph(sb.remote),
      files: hasRepo ? this.listFiles() : [],
    };
  }

  private listFiles(): FileEntry[] {
    const sb = this.sb;
    const unmerged = sb.git(sb.project, ['diff', '--name-only', '--diff-filter=U']);
    const conflicts = new Set(unmerged.code === 0 ? unmerged.out.split('\n').filter(Boolean) : []);
    const files: FileEntry[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (e.name === '.git') continue;
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full);
        else {
          const rel = fwd(path.relative(sb.project, full));
          files.push({ path: rel, conflict: conflicts.has(rel) });
        }
      }
    };
    walk(sb.project);
    return files.sort((a, b) => a.path.localeCompare(b.path)).slice(0, 200);
  }
}
