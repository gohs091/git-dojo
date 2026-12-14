import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { View } from '../shared/types.ts';
import { api } from './api.ts';

interface Props {
  sessionId: string;
  path: string;
  /** 터미널 명령이 실행될 때마다 증가. 저장하지 않은 수정이 없으면 파일을 다시 읽는다 */
  revision: number;
  onSaved(view: View): void;
  onClose(): void;
}

const MARKER = /^(<<<<<<<|=======|>>>>>>>)/;

export function Editor({ sessionId, path, revision, onSaved, onClose }: Props) {
  const [content, setContent] = useState('');
  const [saved, setSaved] = useState('');
  const [error, setError] = useState<string | null>(null);
  const dirty = content !== saved;
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;
  const loadedPath = useRef<string | null>(null);

  useEffect(() => {
    // 다른 파일로 바꿀 때는 항상 새로 읽고, 같은 파일이면 수정 중이 아닐 때만 다시 읽는다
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
          {dirty && <span className="editor-dirty"> ● 저장 안 됨</span>}
        </span>
        {markers > 0 && <span className="badge badge-warn">충돌 표시 {markers}줄 남음</span>}
        <span className="spacer" />
        <button className="btn btn-primary" onClick={() => void save()} disabled={!dirty}>
          저장 (Ctrl+S)
        </button>
        <button className="btn" onClick={onClose}>
          닫기
        </button>
      </div>
      {markers > 0 && (
        <div className="editor-legend">
          <code>{'<<<<<<<'}</code> ~ <code>=======</code> 사이는 <b>현재 브랜치(HEAD)</b> 쪽, <code>=======</code> ~{' '}
          <code>{'>>>>>>>'}</code> 사이는 <b>합치려는 쪽</b> 내용입니다. 원하는 최종 모습으로 고치고 표시 줄 3개를
          지운 뒤 저장하세요.
        </div>
      )}
      {error && <div className="editor-error">{error}</div>}
      <textarea
        className="editor-text"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={onKeyDown}
        spellCheck={false}
        aria-label={`${path} 편집`}
      />
    </div>
  );
}
