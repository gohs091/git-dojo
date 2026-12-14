import { useEffect, useState } from 'react';
import type { ScenarioMeta } from '../shared/types.ts';
import { useI18n } from './i18n.tsx';
import { Inline, Md } from './text.tsx';

type Tab = 'story' | 'concepts' | 'hints' | 'solution';

const TABS: Tab[] = ['story', 'concepts', 'hints', 'solution'];

interface Props {
  meta: ScenarioMeta;
  solved: boolean;
}

export function Guide({ meta, solved }: Props) {
  const { t } = useI18n();
  const g = t.guide;
  const [tab, setTab] = useState<Tab>('story');
  const [hintCount, setHintCount] = useState(0);
  const [unlocked, setUnlocked] = useState(false);

  // Show the solution automatically once the scenario is solved.
  useEffect(() => {
    if (solved) setTab('solution');
  }, [solved]);

  return (
    <aside className="guide">
      <div className="tabs" role="tablist">
        {TABS.map((id) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'tab tab-active' : 'tab'}
            onClick={() => setTab(id)}
          >
            {g.tabs[id]}
          </button>
        ))}
      </div>

      <div className="guide-body">
        {tab === 'story' && (
          <>
            <h3>{g.whatHappened}</h3>
            <Md text={meta.story} />
            <h3>{g.goal}</h3>
            <div className="goal">
              <Md text={meta.goal} />
            </div>
            <p className="muted">
              <Inline text={g.stuck} />
            </p>
          </>
        )}

        {tab === 'concepts' && <Md text={meta.concepts} />}

        {tab === 'hints' && (
          <>
            <p className="muted">{g.hintsNote}</p>
            {meta.hints.slice(0, hintCount).map((hint, i) => (
              <div key={i} className="hint">
                <div className="hint-no">{g.hint(i + 1)}</div>
                <Md text={hint} />
              </div>
            ))}
            {hintCount < meta.hints.length ? (
              <button className="btn" onClick={() => setHintCount(hintCount + 1)}>
                {g.openHint(hintCount + 1, hintCount, meta.hints.length)}
              </button>
            ) : (
              <p className="muted">{g.allHintsOpen}</p>
            )}
          </>
        )}

        {tab === 'solution' &&
          (solved || unlocked ? (
            <>
              {solved && <div className="solved-banner">{g.solvedBanner}</div>}
              <h3>{g.howTo}</h3>
              <ol className="steps">
                {meta.solution.map((step, i) => (
                  <li key={i}>
                    {step.cmd && (
                      <div className="step-cmd">
                        <code>{step.cmd}</code>
                        {step.expectFail && <span className="badge badge-warn">{g.expectFail}</span>}
                      </div>
                    )}
                    {step.edit && (
                      <>
                        <div className="step-cmd">
                          <Inline text={g.editStep(step.edit.file)} />
                        </div>
                        <pre className="md-code">{step.edit.content}</pre>
                      </>
                    )}
                    <Md text={step.why} />
                  </li>
                ))}
              </ol>
              <p className="muted">{g.manyWays}</p>
              <h3>{g.wrapUp}</h3>
              <Md text={meta.wrapUp} />
            </>
          ) : (
            <div className="locked">
              <p>{g.locked}</p>
              <p className="muted">{g.lockedNote}</p>
              <button className="btn" onClick={() => setUnlocked(true)}>
                {g.unlock}
              </button>
            </div>
          ))}
      </div>
    </aside>
  );
}
