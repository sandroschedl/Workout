import { useState } from 'react';
import { Link } from 'react-router-dom';
import { exercises } from '../data/exercises';
import { AREAS, type Area, type Category } from '../data/types';
import { Figure } from '../figure/Figure';
import { dosage } from '../components/format';
import { targetAmount, usePrefs } from '../store/store';

const categories: { id: Category | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'mobility', label: 'Mobility' },
  { id: 'strength', label: 'Strength' },
];

const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1);

export function LibraryPage() {
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [area, setArea] = useState<Area | 'all'>('all');
  const [query, setQuery] = useState('');
  const prefs = usePrefs();
  const q = query.trim().toLowerCase();
  const inCategory = exercises.filter((e) => category === 'all' || e.category === category);
  const areas = AREAS.filter((a) => inCategory.some((e) => e.area === a));
  const shown = inCategory.filter(
    (e) =>
      (area === 'all' || e.area === area) &&
      (!q || `${e.name} ${e.summary} ${e.equipment}`.toLowerCase().includes(q)),
  );

  return (
    <>
      <header className="page-head">
        <h1>Exercise library</h1>
        <p className="muted">
          Mobility drills and calisthenics strength exercises. Tap one for step-by-step instructions and progressions.
        </p>
      </header>

      <div className="toolbar">
        <div className="chips" role="group" aria-label="Filter by type">
          {categories.map((c) => (
            <button
              key={c.id}
              className="chip"
              aria-pressed={category === c.id}
              onClick={() => {
                setCategory(c.id);
                setArea('all');
              }}
            >
              {c.label}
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
      <div className="chips chips-areas" role="group" aria-label="Filter by body area">
        <button className="chip chip-small" aria-pressed={area === 'all'} onClick={() => setArea('all')}>
          All areas
        </button>
        {areas.map((a) => (
          <button key={a} className="chip chip-small" aria-pressed={area === a} onClick={() => setArea(a)}>
            {capitalize(a)}
          </button>
        ))}
      </div>

      <ul className="grid">
        {shown.map((e) => (
          <li key={e.id}>
            <Link to={`/exercise/${e.id}`} className="card exercise-card">
              <Figure animation={e.animation} className="figure-card" label={`${e.name} animation`} />
              <div className="card-body">
                <div className="tags">
                  <span className={`tag tag-${e.area}`}>{e.area}</span>
                  <span className={`tag tag-${e.category}`}>{e.category}</span>
                </div>
                <h2>{e.name}</h2>
                <p className="muted small">
                  {dosage(e.mode, targetAmount(e, prefs), e.perSide)}
                  {prefs[e.id] && <span className="yours"> · yours</span>}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="muted">No exercises match.</p>}
    </>
  );
}
