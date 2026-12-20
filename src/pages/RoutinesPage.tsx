import { Link } from 'react-router-dom';
import { getExercise } from '../data/exercises';
import { routines } from '../data/routines';
import { Figure } from '../figure/Figure';
import { minutes } from '../components/format';
import { totalSeconds } from '../player/player';
import { usePrefs } from '../store/store';

export function RoutinesPage() {
  const prefs = usePrefs();
  return (
    <>
      <header className="page-head">
        <h1>Routines</h1>
        <p className="muted">Pick a routine and the player guides you through every exercise, set and rest.</p>
      </header>
      <ul className="routine-list">
        {routines.map((r) => {
          const first = getExercise(r.items[0].exerciseId);
          return (
            <li key={r.id} className="card routine-card">
              <Figure animation={first.animation} className="figure-thumb" label={`${first.name} animation`} />
              <div className="card-body">
                <span className={`tag tag-${r.category}`}>{r.category}</span>
                <h2>{r.name}</h2>
                <p className="muted">{r.description}</p>
                <p className="small">
                  {r.items.length} exercises · about {minutes(totalSeconds(r, prefs))}
                </p>
                <ol className="routine-items small">
                  {r.items.map((i) => {
                    const ex = getExercise(i.exerciseId);
                    return (
                      <li key={i.exerciseId}>
                        <Link to={`/exercise/${ex.id}`}>{ex.name}</Link>
                        {(prefs[ex.id]?.sets ?? i.sets) > 1 && (
                          <span className="muted"> × {prefs[ex.id]?.sets ?? i.sets} sets</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
                <Link to={`/play/${r.id}`} className="btn btn-primary">
                  Start routine
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
