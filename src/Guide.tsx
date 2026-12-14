import { useEffect, useState } from 'react';
import type { ScenarioMeta } from '../shared/types.ts';
import { Md } from './text.tsx';

type Tab = 'story' | 'concepts' | 'hints' | 'solution';

const TABS: { id: Tab; label: string }[] = [
  { id: 'story', label: '상황' },
  { id: 'concepts', label: '개념' },
  { id: 'hints', label: '힌트' },
  { id: 'solution', label: '해설' },
];

interface Props {
  meta: ScenarioMeta;
  solved: boolean;
}

export function Guide({ meta, solved }: Props) {
  const [tab, setTab] = useState<Tab>('story');
  const [hintCount, setHintCount] = useState(0);
  const [unlocked, setUnlocked] = useState(false);

  // 해결하면 해설 탭을 자동으로 보여 준다
  useEffect(() => {
    if (solved) setTab('solution');
  }, [solved]);

  return (
    <aside className="guide">
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? 'tab tab-active' : 'tab'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="guide-body">
        {tab === 'story' && (
          <>
            <h3>무슨 일이 일어났나</h3>
            <Md text={meta.story} />
            <h3>목표</h3>
            <div className="goal">
              <Md text={meta.goal} />
            </div>
            <p className="muted">
              막히면 <b>개념</b> 탭에서 왜 이런 일이 생기는지 읽어 보고, 그래도 어려우면 <b>힌트</b>를 하나씩 열어
              보세요.
            </p>
          </>
        )}

        {tab === 'concepts' && <Md text={meta.concepts} />}

        {tab === 'hints' && (
          <>
            <p className="muted">힌트는 한 번에 하나씩 열립니다. 뒤로 갈수록 정답에 가깝습니다.</p>
            {meta.hints.slice(0, hintCount).map((hint, i) => (
              <div key={i} className="hint">
                <div className="hint-no">힌트 {i + 1}</div>
                <Md text={hint} />
              </div>
            ))}
            {hintCount < meta.hints.length ? (
              <button className="btn" onClick={() => setHintCount(hintCount + 1)}>
                힌트 {hintCount + 1} 열기 ({hintCount}/{meta.hints.length})
              </button>
            ) : (
              <p className="muted">힌트를 모두 열었습니다. 그래도 막히면 해설 탭을 확인하세요.</p>
            )}
          </>
        )}

        {tab === 'solution' &&
          (solved || unlocked ? (
            <>
              {solved && <div className="solved-banner">해결했습니다! 내가 한 방법과 아래 해설을 비교해 보세요.</div>}
              <h3>이렇게 해결합니다</h3>
              <ol className="steps">
                {meta.solution.map((step, i) => (
                  <li key={i}>
                    {step.cmd && (
                      <div className="step-cmd">
                        <code>{step.cmd}</code>
                        {step.expectFail && <span className="badge badge-warn">에러가 나는 게 정상</span>}
                      </div>
                    )}
                    {step.edit && (
                      <>
                        <div className="step-cmd">
                          에디터에서 <code>{step.edit.file}</code> 을 아래처럼 수정하고 저장
                        </div>
                        <pre className="md-code">{step.edit.content}</pre>
                      </>
                    )}
                    <Md text={step.why} />
                  </li>
                ))}
              </ol>
              <p className="muted">정답이 하나는 아닙니다. 오른쪽 목표가 모두 체크되면 다른 방법이어도 괜찮습니다.</p>
              <h3>정리</h3>
              <Md text={meta.wrapUp} />
            </>
          ) : (
            <div className="locked">
              <p>해설은 문제를 해결하면 열립니다.</p>
              <p className="muted">
                직접 부딪혀 보는 것이 가장 오래 기억에 남습니다. 여기서는 무엇을 망가뜨려도 "처음부터 다시"로 되돌릴
                수 있으니 마음껏 시도해 보세요.
              </p>
              <button className="btn" onClick={() => setUnlocked(true)}>
                그래도 지금 해설 보기
              </button>
            </div>
          ))}
      </div>
    </aside>
  );
}
