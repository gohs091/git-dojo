export type Tok = { t: 'word'; v: string } | { t: 'op'; v: string };

/** 셸을 거치지 않고 명령 줄을 직접 토큰으로 나눈다 (따옴표, &&, ;, >, >>, | 만 이해한다) */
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
      if (i >= line.length) throw new Error('따옴표가 닫히지 않았습니다.');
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
  /** 앞 명령과의 연결 방식 */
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
      if (!next || next.t !== 'word') throw new Error('리다이렉트(>) 뒤에 파일 이름이 필요합니다.');
      current.redirect = { append: tok.v === '>>', target: next.v };
    } else {
      throw new Error('이 훈련 터미널은 파이프(|)를 지원하지 않습니다.');
    }
  }
  if (current.words.length) commands.push(current);
  return commands;
}
