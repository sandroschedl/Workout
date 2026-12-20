import { useState } from 'react';
import { Link } from 'react-router-dom';
import { exercises } from '../data/exercises';
import type { Area } from '../data/types';
import { Figure } from '../figure/Figure';
import { dosage } from '../components/format';

const filters: { id: Area | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'hip', label: 'Hip' },
  { id: 'knee', label: 'Knee' },
];

export function LibraryPage() {
  const [area, setArea] = useState<Area | 'all'>('all');
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = exercises.filter(
    (e) => (area === 'all' || e.area === area) && (!q || `${e.name} ${e.summary}`.toLowerCase().includes(q)),
  );

  return (
    <>
      <header className="page-head">
        <h1>Exercise library</h1>
        <p className="muted">Hip mobility and knee strength exercises. Tap one for step-by-step instructions.</p>
      </header>

      <div className="toolbar">
        <div className="chips" role="group" aria-label="Filter by area">
          {filters.map((f) => (
            <button key={f.id} className="chip" aria-pressed={area === f.id} onClick={() => setArea(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        <input
          className="search"
          type="search"
          placeholder="Search exercises"
          aria-label="Search exercises"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <ul className="grid">
        {shown.map((e) => (
          <li key={e.id}>
            <Link to={`/exercise/${e.id}`} className="card exercise-card">
              <Figure animation={e.animation} className="figure-card" label={`${e.name} animation`} />
              <div className="card-body">
                <span className={`tag tag-${e.area}`}>{e.area}</span>
                <h2>{e.name}</h2>
                <p className="muted small">{dosage(e.mode, e.amount, e.perSide)}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="muted">No exercises match.</p>}
    </>
  );
}
