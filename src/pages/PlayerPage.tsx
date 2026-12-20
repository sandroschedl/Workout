import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getRoutine } from '../data/routines';
import type { Routine } from '../data/types';
import { Figure } from '../figure/Figure';
import { amountLabel, clock, dosage, minutes, weightLabel } from '../components/format';
import { NumberStepper } from '../components/NumberStepper';
import { isTimed, stepSeconds, totalSeconds, type WorkStep } from '../player/player';
import { useLog, usePrefs, type LogEntry } from '../store/store';
import { beep, useRoutinePlayer } from '../player/useRoutinePlayer';

export function PlayerPage() {
  const { routineId = '' } = useParams();
  const routine = getRoutine(routineId);
  const [started, setStarted] = useState(false);
  const [sound, setSound] = useState(true);
  const prefs = usePrefs();

  if (!routine) {
    return (
      <p>
        Routine not found. <Link to="/routines">Back to routines</Link>
      </p>
    );
  }

  if (!started) {
    return (
      <section className="player-intro card">
        <Link to="/routines" className="back">
          ← Routines
        </Link>
        <h1>{routine.name}</h1>
        <p className="lead">{routine.description}</p>
        <p className="muted">
          {routine.items.length} exercises · about {minutes(totalSeconds(routine, prefs))}. Your own targets are used where you set them. Timed holds and rests run on
          their own; tap <strong>Done</strong> after each set of reps.
        </p>
        <label className="toggle">
          <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Sound cues
        </label>
        <button
          className="btn btn-primary btn-big"
          onClick={() => {
            // Starting audio from a click lets browsers allow the later beeps.
            if (sound) beep(990, 60);
            setStarted(true);
          }}
        >
          Start
        </button>
      </section>
    );
  }

  return <Player routine={routine} sound={sound} onSoundChange={setSound} />;
}

function sideLabel(step: WorkStep) {
  return step.side ? (step.side === 'right' ? 'Right side' : 'Left side') : null;
}

function lastTime(log: LogEntry[], exerciseId: string, side?: string): LogEntry | undefined {
  for (let i = log.length - 1; i >= 0; i--) if (log[i].exerciseId === exerciseId && log[i].side === side) return log[i];
}

function Player({ routine, sound, onSoundChange }: { routine: Routine; sound: boolean; onSoundChange: (v: boolean) => void }) {
  const { state, dispatch } = useRoutinePlayer(routine, sound);
  const { steps, index, status, remaining } = state;
  // The log as it was when the routine started, so "last time" doesn't show today's sets.
  const log = useLog();
  const [startLog] = useState(log);
  const step = steps[index];
  const work = step.kind === 'work' ? step : step.next;
  const workSteps = steps.filter((s) => s.kind === 'work');
  const workIndex = workSteps.indexOf(work);

  if (status === 'done') {
    const done = Object.entries(state.results).map(([i, r]) => ({ step: steps[Number(i)] as WorkStep, r }));
    return (
      <section className="player-done card">
        <h1>Nice work! 🎉</h1>
        <p className="lead">You finished {routine.name}.</p>
        {done.length > 0 && (
          <>
            <p className="muted small">Saved to your history:</p>
            <ul className="summary">
              {done.map(({ step, r }, i) => (
                <li key={i}>
                  <span>
                    {step.exercise.name}
                    {step.side && <span className="muted"> ({step.side})</span>}
                  </span>
                  <strong>
                    {amountLabel(step.exercise.mode, r.amount)} {weightLabel(r.weight)}
                  </strong>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="row">
          <button className="btn btn-primary" onClick={() => dispatch({ type: 'restart' })}>
            Do it again
          </button>
          <Link className="btn btn-ghost" to="/history">
            View history
          </Link>
        </div>
      </section>
    );
  }

  const timed = isTimed(step);
  const total = stepSeconds(step) + state.extra;
  const progress = timed && total > 0 ? 1 - remaining / total : 0;
  const isRest = step.kind === 'rest';

  return (
    <section className={`player ${isRest ? 'is-rest' : 'is-work'}`}>
      <div className="player-top">
        <Link to="/routines" className="back">
          ← Quit
        </Link>
        <span className="muted small">
          Set {workIndex + 1} of {workSteps.length}
        </span>
        <label className="toggle small">
          <input type="checkbox" checked={sound} onChange={(e) => onSoundChange(e.target.checked)} /> Sound
        </label>
      </div>
      <div className="progress" aria-hidden>
        <div style={{ width: `${((workIndex + (isRest ? 0 : 0.5)) / workSteps.length) * 100}%` }} />
      </div>

      <div className="player-main">
        <div className="card player-figure">
          <Figure
            animation={work.exercise.animation}
            paused={status === 'paused'}
            mirror={work.side === 'left'}
            className="figure-large"
            label={`${work.exercise.name} animation`}
          />
        </div>

        <div className="player-info">
          <p className="eyebrow">{isRest ? `${step.label} · up next` : 'Now'}</p>
          <h1>{work.exercise.name}</h1>
          <p className="muted">
            {[sideLabel(work), work.sets > 1 ? `Set ${work.set} of ${work.sets}` : null].filter(Boolean).join(' · ') ||
              ' '}
          </p>

          <div className="player-inputs">
            {timed ? (
              <div className="timer" role="timer" aria-live="off">
                <svg viewBox="0 0 120 120" className="ring">
                  <circle cx="60" cy="60" r="52" className="ring-bg" />
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    className="ring-fg"
                    strokeDasharray={2 * Math.PI * 52}
                    strokeDashoffset={2 * Math.PI * 52 * progress}
                  />
                </svg>
                <span className="timer-text">{clock(remaining)}</span>
              </div>
            ) : (
              <div className="reps">
                <span className="muted small">Target {step.kind === 'work' ? step.amount : ''} reps · log what you did</span>
                <NumberStepper
                  label={work.side ? 'Reps on this side' : 'Reps'}
                  value={state.reps}
                  min={0}
                  max={500}
                  size="big"
                  onChange={(reps) => dispatch({ type: 'setReps', reps: reps ?? 0 })}
                />
              </div>
            )}

            {!isRest && (work.exercise.category === 'strength' || state.weight) && (
              <NumberStepper
                label="Added weight"
                unit="kg"
                value={state.weight}
                placeholder="0"
                step={2.5}
                onChange={(weight) => dispatch({ type: 'setWeight', weight })}
              />
            )}
          </div>

          {(() => {
            const last = lastTime(startLog, work.exercise.id, work.side);
            return (
              last && (
                <p className="muted small last-time">
                  Last time: {amountLabel(last.mode, last.amount)} {weightLabel(last.weight)}
                </p>
              )
            );
          })()}

          {isRest ? (
            <p className="muted small">
              {dosage(work.exercise.mode, work.amount, false)} {weightLabel(work.weight)} · {work.exercise.summary}
            </p>
          ) : (
            <ul className="player-cues">
              {work.exercise.cues.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          )}

          <div className="controls">
            <button className="btn btn-ghost" onClick={() => dispatch({ type: 'prev' })} disabled={workIndex <= 0}>
              ← Back
            </button>
            {status === 'paused' ? (
              <button className="btn btn-primary" onClick={() => dispatch({ type: 'resume' })}>
                Resume
              </button>
            ) : (
              <button className="btn btn-ghost" onClick={() => dispatch({ type: 'pause' })}>
                Pause
              </button>
            )}
            {timed && !isRest && (
              <button className="btn btn-ghost" onClick={() => dispatch({ type: 'extend', seconds: 10 })}>
                +10 s
              </button>
            )}
            {timed && !isRest ? (
              <button className="btn btn-primary" onClick={() => dispatch({ type: 'next' })}>
                Stop ✓
              </button>
            ) : timed ? (
              <button className="btn btn-ghost" onClick={() => dispatch({ type: 'next' })}>
                Skip →
              </button>
            ) : (
              <button className="btn btn-primary" onClick={() => dispatch({ type: 'next' })}>
                Done ✓
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
