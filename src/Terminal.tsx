import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { View } from '../shared/types.ts';
import { Ansi } from './text.tsx';

export interface Entry {
  cwd: string;
  branch: string | null;
  state: string | null;
  cmd: string;
  /** null 이면 아직 실행 중 */
  out: string | null;
}

function Prompt({ cwd, branch, state }: Pick<Entry, 'cwd' | 'branch' | 'state'>) {
  return (
    <>
      <span className="prompt-path">{cwd}</span>
      {branch && (
        <span className="prompt-branch">
          {' '}
          ({branch}
          {state && <span className="prompt-state">|{state}</span>})
        </span>
      )}
      <span className="prompt-dollar"> $ </span>
    </>
  );
}

interface Props {
  intro: string;
  entries: Entry[];
  view: View | null;
  busy: boolean;
  onRun(line: string): void;
  onClear(): void;
}

export function Terminal({ intro, entries, view, busy, onRun, onClear }: Props) {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [entries, view]);

  useEffect(() => {
    if (!busy) inputRef.current?.focus();
  }, [busy, view]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const line = input.trim();
      if (!line || busy) return;
      setHistory((h) => [...h, line]);
      setCursor(-1);
      setInput('');
      onRun(line);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!history.length) return;
      const next = cursor === -1 ? history.length - 1 : Math.max(0, cursor - 1);
      setCursor(next);
      setInput(history[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (cursor === -1) return;
      const next = cursor + 1;
      if (next >= history.length) {
        setCursor(-1);
        setInput('');
      } else {
        setCursor(next);
        setInput(history[next]);
      }
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      onClear();
    }
  };

  return (
    <div
      className="terminal"
      ref={scroller}
      onMouseUp={() => {
        // 출력 텍스트를 드래그해서 복사하는 중이 아니면 입력창에 포커스
        if (!window.getSelection()?.toString()) inputRef.current?.focus();
      }}
    >
      <div className="term-intro">{intro}</div>
      {entries.map((entry, i) => (
        <div key={i} className="term-entry">
          <div className="term-line">
            <Prompt {...entry} />
            <span>{entry.cmd}</span>
          </div>
          {entry.out === null ? (
            <div className="term-running">실행 중...</div>
          ) : (
            entry.out && (
              <pre className="term-out">
                <Ansi text={entry.out.replace(/\n$/, '')} />
              </pre>
            )
          )}
        </div>
      ))}
      {view && !busy && (
        <div className="term-line term-input-line">
          <Prompt cwd={view.cwd} branch={view.branch} state={view.state} />
          <input
            ref={inputRef}
            className="term-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            aria-label="터미널 명령 입력"
          />
        </div>
      )}
    </div>
  );
}
