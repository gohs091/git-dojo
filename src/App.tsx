import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScenarioMeta, View } from '../shared/types.ts';
import { api } from './api.ts';
import { Editor } from './Editor.tsx';
import { Guide } from './Guide.tsx';
import { Terminal, type Entry } from './Terminal.tsx';
import { Ansi } from './text.tsx';

const LEVELS = { 1: '입문', 2: '실전', 3: '위기' } as const;
const SOLVED_KEY = 'git-dojo:solved';

function loadSolved(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SOLVED_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function App() {
  const [metas, setMetas] = useState<ScenarioMeta[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [solved, setSolved] = useState<string[]>(loadSolved);

  useEffect(() => {
    api.scenarios().then(setMetas, (e: Error) => setError(e.message));
  }, []);

  const markSolved = useCallback((id: string) => {
    setSolved((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(SOLVED_KEY, JSON.stringify(next));
      } catch {
        // 저장이 막힌 브라우저에서도 훈련은 계속할 수 있다
      }
      return next;
    });
  }, []);

  if (error) {
    return (
      <div className="center">
        <p>서버에 연결할 수 없습니다: {error}</p>
        <p className="muted">
          <code>npm run dev</code> 로 서버와 화면을 함께 실행했는지 확인해 주세요.
        </p>
      </div>
    );
  }
  if (!metas) return <div className="center muted">불러오는 중...</div>;

  const index = metas.findIndex((m) => m.id === currentId);
  if (index >= 0) {
    const next = metas[index + 1];
    return (
      <Play
        key={metas[index].id}
        meta={metas[index]}
        onExit={() => setCurrentId(null)}
        onSolved={markSolved}
        onNext={next ? () => setCurrentId(next.id) : null}
      />
    );
  }

  return (
    <div className="home">
      <header className="home-head">
        <h1>Git 도장</h1>
        <p>
          협업하다 한 번쯤 겪는 git 사고를 <b>진짜 git</b>으로 재현해 두었습니다. 터미널에서 직접 해결해 보세요.
          여기서는 무엇을 망가뜨려도 괜찮습니다.
        </p>
        <p className="muted">
          진행: {solved.filter((id) => metas.some((m) => m.id === id)).length} / {metas.length} 해결
        </p>
      </header>
      <div className="cards">
        {metas.map((m, i) => (
          <button key={m.id} className="card" onClick={() => setCurrentId(m.id)}>
            <div className="card-top">
              <span className="card-no">{String(i + 1).padStart(2, '0')}</span>
              <span className={`badge level-${m.level}`}>{LEVELS[m.level]}</span>
              {solved.includes(m.id) && <span className="badge badge-ok">해결</span>}
            </div>
            <h2>{m.title}</h2>
            <p>{m.summary}</p>
            <div className="tags">
              {m.tags.map((t) => (
                <span key={t} className="tag">
                  {t}
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

interface PlayProps {
  meta: ScenarioMeta;
  onExit(): void;
  onSolved(id: string): void;
  onNext: (() => void) | null;
}

function Play({ meta, onExit, onSolved, onNext }: PlayProps) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const previous = useRef<string | null>(null);

  useEffect(() => {
    let stale = false;
    setSessionId(null);
    setView(null);
    setEntries([]);
    setFile(null);
    setError(null);
    api.start(meta.id, previous.current).then(
      (r) => {
        previous.current = r.sessionId;
        if (stale) return;
        setSessionId(r.sessionId);
        setView(r.view);
      },
      (e: Error) => !stale && setError(e.message),
    );
    return () => {
      stale = true;
    };
  }, [meta.id, attempt]);

  useEffect(() => {
    if (view?.solved) onSolved(meta.id);
  }, [view?.solved, meta.id, onSolved]);

  const run = async (line: string) => {
    if (!sessionId || !view) return;
    setBusy(true);
    setEntries((prev) => [...prev, { cwd: view.cwd, branch: view.branch, state: view.state, cmd: line, out: null }]);
    let out: string;
    let clear = false;
    try {
      const r = await api.exec(sessionId, line);
      out = r.output;
      clear = r.clear === true;
      setView(r.view);
      if (r.openFile) setFile(r.openFile);
    } catch (e) {
      out = `[훈련장] ${(e as Error).message}\n`;
    }
    setEntries((prev) => (clear ? [] : prev.map((entry, i) => (i === prev.length - 1 ? { ...entry, out } : entry))));
    setRevision((n) => n + 1);
    setBusy(false);
  };

  const done = view?.checks.filter((c) => c.done).length ?? 0;

  return (
    <div className="play">
      <header className="play-head">
        <button className="btn" onClick={onExit}>
          ← 목록
        </button>
        <h1>{meta.title}</h1>
        <span className={`badge level-${meta.level}`}>{LEVELS[meta.level]}</span>
        <span className="spacer" />
        {view?.solved && onNext && (
          <button className="btn btn-primary" onClick={onNext}>
            다음 훈련 →
          </button>
        )}
        <button className="btn" onClick={() => setAttempt((n) => n + 1)} title="상황을 처음 상태로 다시 만듭니다">
          처음부터 다시
        </button>
      </header>

      <Guide meta={meta} solved={view?.solved ?? false} />

      <main className="work">
        {error ? (
          <div className="center">상황을 준비하지 못했습니다: {error}</div>
        ) : !view ? (
          <div className="center muted">상황을 만드는 중... (실제 저장소를 준비하고 있어요)</div>
        ) : (
          <>
            <Terminal
              intro={`[훈련장] ${meta.title}\nhelp 를 입력하면 쓸 수 있는 명령을 볼 수 있어요. 파일을 고칠 때는 오른쪽 파일 목록을 클릭하거나 code <파일> 을 입력하세요.`}
              entries={entries}
              view={view}
              busy={busy}
              onRun={(line) => void run(line)}
              onClear={() => setEntries([])}
            />
            {file && sessionId && (
              <Editor
                sessionId={sessionId}
                path={file}
                revision={revision}
                onSaved={setView}
                onClose={() => setFile(null)}
              />
            )}
          </>
        )}
      </main>

      <aside className="status">
        {view && (
          <>
            <section>
              <h3>
                목표 <span className="muted">{done}/{view.checks.length}</span>
              </h3>
              <ul className="checks">
                {view.checks.map((c) => (
                  <li key={c.label} className={c.done ? 'check check-done' : 'check'}>
                    <span className="check-box" aria-hidden="true">
                      {c.done ? '✓' : ''}
                    </span>
                    <span>{c.label}</span>
                  </li>
                ))}
              </ul>
              {view.solved && <div className="solved-banner">모든 목표를 달성했습니다.</div>}
            </section>

            <section>
              <h3>파일</h3>
              <ul className="files">
                {view.files.map((f) => (
                  <li key={f.path}>
                    <button className={f.path === file ? 'file file-open' : 'file'} onClick={() => setFile(f.path)}>
                      {f.path}
                      {f.conflict && <span className="badge badge-warn">충돌</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3>내 로컬 저장소</h3>
              <pre className="graph">{view.graphLocal ? <Ansi text={view.graphLocal} /> : '(커밋 없음)'}</pre>
              <h3>원격 저장소 (origin) 의 실제 상태</h3>
              <pre className="graph">{view.graphRemote ? <Ansi text={view.graphRemote} /> : '(커밋 없음)'}</pre>
              <p className="muted small">
                로컬 그래프의 <code>origin/main</code> 은 마지막으로 fetch/pull/push 했을 때의 기억입니다. 원격의
                실제 상태와 다를 수 있습니다.
              </p>
            </section>
          </>
        )}
      </aside>
    </div>
  );
}
