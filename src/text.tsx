import type { ReactNode } from 'react';

// ---- ANSI colors (git output) ----

/** Turns the ANSI color codes git prints into spans. */
export function Ansi({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  let fg: string | null = null;
  let bold = false;
  let key = 0;
  // eslint-disable-next-line no-control-regex
  const re = /\x1b\[([0-9;]*)([A-Za-z])/g;
  let last = 0;
  const push = (chunk: string) => {
    if (!chunk) return;
    const cls = [fg ? `fg-${fg}` : '', bold ? 'bold' : ''].filter(Boolean).join(' ');
    nodes.push(cls ? <span key={key++} className={cls}>{chunk}</span> : chunk);
  };
  for (let m = re.exec(text); m; m = re.exec(text)) {
    push(text.slice(last, m.index));
    last = m.index + m[0].length;
    if (m[2] !== 'm') continue;
    for (const code of (m[1] || '0').split(';').map(Number)) {
      if (code === 0) {
        fg = null;
        bold = false;
      } else if (code === 1) bold = true;
      else if (code === 22) bold = false;
      else if (code === 39) fg = null;
      else if ((code >= 30 && code <= 37) || (code >= 90 && code <= 97)) fg = String(code);
    }
  }
  push(text.slice(last));
  return <>{nodes}</>;
}

// ---- A tiny Markdown renderer (for scenario text) ----

function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith('`') && part.length > 2) return <code key={i}>{part.slice(1, -1)}</code>;
    // Bold text may contain `code`, so render its inside again.
    if (part.startsWith('**') && part.length > 4) return <strong key={i}>{inline(part.slice(2, -2))}</strong>;
    return part;
  });
}

/** Inline Markdown only: `code` and **bold**. */
export function Inline({ text }: { text: string }) {
  return <>{inline(text)}</>;
}

/** Supports paragraphs, `### heading`, `- list`, ``` code blocks, `code` and **bold**. */
export function Md({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  const lines = text.split('\n');
  let para: string[] = [];
  let list: string[] = [];
  let key = 0;
  const flush = () => {
    if (para.length) blocks.push(<p key={key++}>{inline(para.join(' '))}</p>);
    if (list.length) {
      blocks.push(
        <ul key={key++}>
          {list.map((item, i) => (
            <li key={i}>{inline(item)}</li>
          ))}
        </ul>,
      );
    }
    para = [];
    list = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('```')) {
      flush();
      const code: string[] = [];
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) code.push(lines[i]);
      blocks.push(<pre key={key++} className="md-code">{code.join('\n')}</pre>);
    } else if (line.startsWith('### ')) {
      flush();
      blocks.push(<h4 key={key++}>{inline(line.slice(4))}</h4>);
    } else if (line.startsWith('- ')) {
      if (para.length) flush();
      list.push(line.slice(2));
    } else if (line.trim() === '') {
      flush();
    } else {
      if (list.length) flush();
      para.push(line);
    }
  }
  flush();
  return <div className="md">{blocks}</div>;
}
