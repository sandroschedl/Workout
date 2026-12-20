import { useState } from 'react';
import type { Exercise } from '../data/types';
import {
  bestEntry,
  deleteLogEntry,
  newId,
  resetPref,
  saveLogEntries,
  setPref,
  targetAmount,
  useLog,
  usePrefs,
} from '../store/store';
import { NumberStepper } from './NumberStepper';
import { amountLabel, dayLabel, timeLabel, weightLabel } from './format';

const unitOf = (ex: Exercise) => (ex.mode === 'reps' ? 'reps' : 's');
const amountStep = (ex: Exercise) => (ex.mode === 'reps' ? 1 : 5);

/** The user's own target for an exercise, used everywhere instead of the default. */
export function MyTarget({ exercise }: { exercise: Exercise }) {
  const prefs = usePrefs();
  const pref = prefs[exercise.id] ?? {};
  const custom = Object.keys(pref).length > 0;

  return (
    <section className="card panel">
      <div className="panel-head">
        <h2>Your target</h2>
        {custom && (
          <button className="btn btn-ghost btn-small" onClick={() => resetPref(exercise.id)}>
            Reset to default
          </button>
        )}
      </div>
      <p className="muted small">
        Routines use these instead of the defaults. Leave a field empty to keep the default (for sets: what each routine says).
      </p>
      <div className="stepper-grid">
        <NumberStepper
          label={exercise.mode === 'reps' ? 'Reps' : 'Seconds'}
          unit={unitOf(exercise)}
          value={pref.amount}
          placeholder={String(exercise.amount)}
          step={amountStep(exercise)}
          min={1}
          onChange={(amount) => setPref(exercise.id, { amount })}
        />
        <NumberStepper
          label="Sets"
          value={pref.sets}
          placeholder="–"
          min={1}
          max={20}
          onChange={(sets) => setPref(exercise.id, { sets })}
        />
        <NumberStepper
          label="Added weight"
          unit="kg"
          value={pref.weight}
          placeholder="0"
          step={2.5}
          onChange={(weight) => setPref(exercise.id, { weight: weight || undefined })}
        />
      </div>
    </section>
  );
}

/** Log a set by hand and see this exercise's history. */
export function MyLog({ exercise }: { exercise: Exercise }) {
  const prefs = usePrefs();
  const log = useLog().filter((e) => e.exerciseId === exercise.id);
  const [amount, setAmount] = useState<number | undefined>(undefined);
  const [weight, setWeight] = useState<number | undefined>(undefined);
  const [side, setSide] = useState<'right' | 'left'>('right');
  const [saved, setSaved] = useState(false);

  const defaultAmount = targetAmount(exercise, prefs);
  const defaultWeight = prefs[exercise.id]?.weight;
  const best = bestEntry(log);
  const recent = [...log].reverse().slice(0, 15);

  const save = () => {
    const a = amount ?? defaultAmount;
    if (!a) return;
    saveLogEntries([
      {
        id: newId(),
        at: new Date().toISOString(),
        exerciseId: exercise.id,
        mode: exercise.mode,
        amount: a,
        weight: (weight ?? defaultWeight) || undefined,
        side: exercise.perSide ? side : undefined,
      },
    ]);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1500);
  };

  return (
    <section className="card panel">
      <div className="panel-head">
        <h2>Your log</h2>
        {best && (
          <span className="best small">
            Best: {amountLabel(best.mode, best.amount)} {weightLabel(best.weight)}
          </span>
        )}
      </div>

      <div className="stepper-grid">
        <NumberStepper
          label={exercise.mode === 'reps' ? 'Reps done' : 'Seconds held'}
          unit={unitOf(exercise)}
          value={amount}
          placeholder={String(defaultAmount)}
          step={amountStep(exercise)}
          min={1}
          onChange={setAmount}
        />
        <NumberStepper
          label="Added weight"
          unit="kg"
          value={weight}
          placeholder={String(defaultWeight ?? 0)}
          step={2.5}
          onChange={setWeight}
        />
        {exercise.perSide && (
          <div className="stepper">
            <span className="stepper-label">Side</span>
            <div className="chips">
              {(['right', 'left'] as const).map((s) => (
                <button key={s} className="chip" aria-pressed={side === s} onClick={() => setSide(s)}>
                  {s === 'right' ? 'Right' : 'Left'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <button className="btn btn-primary" onClick={save}>
        {saved ? 'Saved ✓' : 'Log a set'}
      </button>

      {recent.length > 0 ? (
        <ul className="log-list">
          {recent.map((e) => (
            <li key={e.id}>
              <span>
                <strong>{amountLabel(e.mode, e.amount)}</strong> {weightLabel(e.weight)}
                {e.side && <span className="muted"> · {e.side}</span>}
              </span>
              <span className="muted small">
                {dayLabel(e.at)}, {timeLabel(e.at)}
              </span>
              <button className="icon-btn" aria-label="Delete entry" onClick={() => deleteLogEntry(e.id)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted small">Nothing logged yet. Sets you finish in a routine show up here too.</p>
      )}
    </section>
  );
}
