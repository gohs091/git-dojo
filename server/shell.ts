/** Why a command line could not be parsed. Translated for the learner in `server/messages.ts`. */
export type ShellSyntaxReason = 'unclosedQuote' | 'missingRedirectTarget' | 'pipeUnsupported';

export class ShellSyntaxError extends Error {
  reason: ShellSyntaxReason;
  constructor(reason: ShellSyntaxReason) {
    super(reason);
    this.reason = reason;
  }
}

export type Tok = { t: 'word'; v: string } | { t: 'op'; v: string };

/** Splits a command line into tokens without a real shell. Understands only quotes, &&, ;, >, >> and |. */
export function tokenize(line: string): Tok[] {
  const toks: Tok[] = [];
  let word = '';
  let started = false;
  const flush = () => {
    if (started) toks.push({ t: 'word', v: word });
    word = '';
    started = false;
  };

  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'" || c === '"') {
      started = true;
      const end = c;
      i++;
      for (; i < line.length && line[i] !== end; i++) {
        if (end === '"' && line[i] === '\\' && (line[i + 1] === '"' || line[i + 1] === '\\')) i++;
        word += line[i];
      }
      if (i >= line.length) throw new ShellSyntaxError('unclosedQuote');
    } else if (c === ' ' || c === '\t') {
      flush();
    } else if (c === '&' && line[i + 1] === '&') {
      flush();
      toks.push({ t: 'op', v: '&&' });
      i++;
    } else if (c === '>' && line[i + 1] === '>') {
      flush();
      toks.push({ t: 'op', v: '>>' });
      i++;
    } else if (c === ';' || c === '>' || c === '|') {
      flush();
      toks.push({ t: 'op', v: c });
    } else {
      word += c;
      started = true;
    }
  }
  flush();
  return toks;
}

export interface Command {
  words: string[];
  redirect?: { append: boolean; target: string };
  /** How this command is joined to the previous one. */
  join: '&&' | ';';
}

export function parse(line: string): Command[] {
  const commands: Command[] = [];
  let current: Command = { words: [], join: ';' };
  const toks = tokenize(line);
  for (let i = 0; i < toks.length; i++) {
    const tok = toks[i];
    if (tok.t === 'word') {
      current.words.push(tok.v);
    } else if (tok.v === '&&' || tok.v === ';') {
      if (current.words.length) commands.push(current);
      current = { words: [], join: tok.v };
    } else if (tok.v === '>' || tok.v === '>>') {
      const next = toks[++i];
      if (!next || next.t !== 'word') throw new ShellSyntaxError('missingRedirectTarget');
      current.redirect = { append: tok.v === '>>', target: next.v };
    } else {
      throw new ShellSyntaxError('pipeUnsupported');
    }
  }
  if (current.words.length) commands.push(current);
  return commands;
}
