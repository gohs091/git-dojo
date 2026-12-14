import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { View } from '../shared/types.ts';
import { api } from './api.ts';
import { useI18n } from './i18n.tsx';
import { Inline } from './text.tsx';

interface Props {
  sessionId: string;
  path: string;
  /** Increments after every terminal command. The file is reloaded unless it has unsaved edits. */
  revision: number;
  onSaved(view: View): void;
  onClose(): void;
}

const MARKER = /^(<<<<<<<|=======|>>>>>>>)/;

export function Editor({ sessionId, path, revision, onSaved, onClose }: Props) {
  const { t } = useI18n();
  const [content, setContent] = useState('');
  const [saved, setSaved] = useState('');
  const [error, setError] = useState<string | null>(null);
  const dirty = content !== saved;
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;
  const loadedPath = useRef<string | null>(null);

  useEffect(() => {
    // Always load a newly opened file; reload the same file only when it has no unsaved edits.
    if (loadedPath.current === path && dirtyRef.current) return;
    let stale = false;
    api
      .readFile(sessionId, path)
      .then((r) => {
        if (stale) return;
        loadedPath.current = path;
        setContent(r.content);
        setSaved(r.content);
        setError(null);
      })
      .catch((e: Error) => !stale && setError(e.message));
    return () => {
      stale = true;
    };
  }, [sessionId, path, revision]);

  const save = async () => {
    try {
      const r = await api.writeFile(sessionId, path, content);
      setSaved(content);
      setError(null);
      onSaved(r.view);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 's' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void save();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const { selectionStart: start, selectionEnd: end } = el;
      setContent(content.slice(0, start) + '  ' + content.slice(end));
      requestAnimationFrame(() => el.setSelectionRange(start + 2, start + 2));
    }
  };

  const markers = content.split('\n').filter((line) => MARKER.test(line)).length;

  return (
    <div className="editor">
      <div className="editor-bar">
        <span className="editor-path">
          {path}
          {dirty && <span className="editor-dirty">{t.editor.unsaved}</span>}
        </span>
        {markers > 0 && <span className="badge badge-warn">{t.editor.markersLeft(markers)}</span>}
        <span className="spacer" />
        <button className="btn btn-primary" onClick={() => void save()} disabled={!dirty}>
          {t.editor.save}
        </button>
        <button className="btn" onClick={onClose}>
          {t.editor.close}
        </button>
      </div>
      {markers > 0 && (
        <div className="editor-legend">
          <Inline text={t.editor.legend} />
        </div>
      )}
      {error && <div className="editor-error">{error}</div>}
      <textarea
        className="editor-text"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={onKeyDown}
        spellCheck={false}
        aria-label={t.editor.editLabel(path)}
      />
    </div>
  );
}
