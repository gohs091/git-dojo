import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Locale } from '../shared/i18n.ts';
import type { ScenarioMeta, View } from '../shared/types.ts';
import { api } from './api.ts';
import { Editor } from './Editor.tsx';
import { Guide } from './Guide.tsx';
import { detectLocale, I18nContext, LanguagePicker, MESSAGES, saveLocale, useI18n } from './i18n.tsx';
import { Terminal, type Entry } from './Terminal.tsx';
import { Ansi, Inline } from './text.tsx';

const SOLVED_KEY = 'git-dojo:solved';

function loadSolved(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SOLVED_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function App() {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const initial = detectLocale();
    api.setLocale(initial);
    return initial;
  });
  const setLocale = useCallback((next: Locale) => {
    api.setLocale(next);
    saveLocale(next);
    setLocaleState(next);
  }, []);
  const i18n = useMemo(() => ({ locale, t: MESSAGES[locale], setLocale }), [locale, setLocale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = MESSAGES[locale].appName;
  }, [locale]);

  return (
    <I18nContext.Provider value={i18n}>
      <Main />
    </I18nContext.Provider>
  );
}

function Main() {
  const { locale, t } = useI18n();
  const [metas, setMetas] = useState<ScenarioMeta[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [solved, setSolved] = useState<string[]>(loadSolved);

  // Refetch in the new language, keeping the old list on screen meanwhile so an open scenario stays mounted.
  useEffect(() => {
    let stale = false;
    api.scenarios().then(
      (m) => !stale && setMetas(m),
      (e: Error) => !stale && setError(e.message),
    );
    return () => {
      stale = true;
    };
  }, [locale]);

  const markSolved = useCallback((id: string) => {
    setSolved((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(SOLVED_KEY, JSON.stringify(next));
      } catch {
        // Practice still works when storage is blocked.
      }
      return next;
    });
  }, []);

  if (error) {
    return (
      <div className="center">
        <p>{t.serverUnreachable(error)}</p>
        <p className="muted">
          <Inline text={t.serverHint} />
        </p>
      </div>
    );
  }
  if (!metas) return <div className="center muted">{t.loading}</div>;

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
        <div className="home-title">
          <h1>{t.appName}</h1>
          <LanguagePicker />
        </div>
        <p>
          <Inline text={t.home.intro} />
        </p>
        <p className="muted">
          {t.home.progress(solved.filter((id) => metas.some((m) => m.id === id)).length, metas.length)}
        </p>
      </header>
      <div className="cards">
        {metas.map((m, i) => (
          <button key={m.id} className="card" onClick={() => setCurrentId(m.id)}>
            <div className="card-top">
              <span className="card-no">{String(i + 1).padStart(2, '0')}</span>
              <span className={`badge level-${m.level}`}>{t.levels[m.level]}</span>
              {solved.includes(m.id) && <span className="badge badge-ok">{t.home.solved}</span>}
            </div>
            <h2>{m.title}</h2>
            <p>
              <Inline text={m.summary} />
            </p>
            <div className="tags">
              {m.tags.map((tag) => (
                <span key={tag} className="tag">
                  {tag}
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
  const { locale, t } = useI18n();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const previous = useRef<string | null>(null);
  const viewLocale = useRef(locale);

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

  // After a language switch, fetch the view again so goal labels follow.
  useEffect(() => {
    if (!sessionId || viewLocale.current === locale) return;
    viewLocale.current = locale;
    api.view(sessionId).then(
      (r) => setView(r.view),
      () => {},
    );
  }, [locale, sessionId]);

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
      out = t.play.errorLine((e as Error).message);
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
          {t.play.back}
        </button>
        <h1>{meta.title}</h1>
        <span className={`badge level-${meta.level}`}>{t.levels[meta.level]}</span>
        <span className="spacer" />
        {view?.solved && onNext && (
          <button className="btn btn-primary" onClick={onNext}>
            {t.play.next}
          </button>
        )}
        <button className="btn" onClick={() => setAttempt((n) => n + 1)} title={t.play.restartTitle}>
          {t.play.restart}
        </button>
        <LanguagePicker />
      </header>

      <Guide meta={meta} solved={view?.solved ?? false} />

      <main className="work">
        {error ? (
          <div className="center">{t.play.setupFailed(error)}</div>
        ) : !view ? (
          <div className="center muted">{t.play.settingUp}</div>
        ) : (
          <>
            <Terminal
              intro={t.play.intro(meta.title)}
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
                {t.play.goals} <span className="muted">{done}/{view.checks.length}</span>
              </h3>
              <ul className="checks">
                {view.checks.map((c, i) => (
                  <li key={i} className={c.done ? 'check check-done' : 'check'}>
                    <span className="check-box" aria-hidden="true">
                      {c.done ? '✓' : ''}
                    </span>
                    <span>{c.label}</span>
                  </li>
                ))}
              </ul>
              {view.solved && <div className="solved-banner">{t.play.allDone}</div>}
            </section>

            <section>
              <h3>{t.play.files}</h3>
              <ul className="files">
                {view.files.map((f) => (
                  <li key={f.path}>
                    <button className={f.path === file ? 'file file-open' : 'file'} onClick={() => setFile(f.path)}>
                      {f.path}
                      {f.conflict && <span className="badge badge-warn">{t.play.conflict}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3>{t.play.local}</h3>
              <pre className="graph">{view.graphLocal ? <Ansi text={view.graphLocal} /> : t.play.noCommits}</pre>
              <h3>{t.play.remote}</h3>
              <pre className="graph">{view.graphRemote ? <Ansi text={view.graphRemote} /> : t.play.noCommits}</pre>
              <p className="muted small">
                <Inline text={t.play.originNote} />
              </p>
            </section>
          </>
        )}
      </aside>
    </div>
  );
}
