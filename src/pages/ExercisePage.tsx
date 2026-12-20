import { Link, useParams } from 'react-router-dom';
import { exerciseById } from '../data/exercises';
import { routines } from '../data/routines';
import { Figure } from '../figure/Figure';
import { dosage } from '../components/format';
import { MyLog, MyTarget } from '../components/MyExercise';
import { targetAmount, usePrefs } from '../store/store';
import { useState } from 'react';

export function ExercisePage() {
  const { id = '' } = useParams();
  const ex = exerciseById.get(id);
  const [paused, setPaused] = useState(false);
  const prefs = usePrefs();

  if (!ex) {
    return (
      <p>
        Exercise not found. <Link to="/">Back to the library</Link>
      </p>
    );
  }

  const usedIn = routines.filter((r) => r.items.some((i) => i.exerciseId === ex.id));

  return (
    <article className="detail">
      <Link to="/" className="back">
        ← Library
      </Link>
      <div className="detail-layout">
        <div className="detail-side">
          <div className="detail-figure card">
            <Figure animation={ex.animation} paused={paused} className="figure-large" label={`${ex.name} animation`} />
            <button className="btn btn-ghost" onClick={() => setPaused((p) => !p)}>
              {paused ? 'Play animation' : 'Pause animation'}
            </button>
          </div>
          <MyTarget exercise={ex} />
          <MyLog exercise={ex} />
        </div>

        <div>
          <div className="tags">
            <span className={`tag tag-${ex.area}`}>{ex.area}</span>
            <span className={`tag tag-${ex.category}`}>{ex.category}</span>
          </div>
          <h1>{ex.name}</h1>
          <p className="lead">{ex.summary}</p>

          <dl className="facts">
            <div>
              <dt>{prefs[ex.id]?.amount ? 'Your dose' : 'Dose'}</dt>
              <dd>{dosage(ex.mode, targetAmount(ex, prefs), ex.perSide)}</dd>
            </div>
            <div>
              <dt>Level</dt>
              <dd>{ex.level}</dd>
            </div>
            <div>
              <dt>Equipment</dt>
              <dd>{ex.equipment}</dd>
            </div>
          </dl>

          <h2>How to do it</h2>
          <ol className="steps">
            {ex.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>

          <h2>Cues</h2>
          <ul>
            {ex.cues.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>

          <h2>Common mistakes</h2>
          <ul>
            {ex.mistakes.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>

          {ex.progressions && (
            <>
              <h2>Progressions</h2>
              <p className="muted small">From easier to harder. Move on once you can do all sets with good form.</p>
              <ol className="ladder">
                {ex.progressions.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </>
          )}

          {usedIn.length > 0 && (
            <>
              <h2>In these routines</h2>
              <ul className="inline-links">
                {usedIn.map((r) => (
                  <li key={r.id}>
                    <Link to={`/play/${r.id}`}>{r.name}</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
