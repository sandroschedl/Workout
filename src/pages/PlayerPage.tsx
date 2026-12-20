import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getRoutine } from '../data/routines';
import type { Routine } from '../data/types';
import { Figure } from '../figure/Figure';
import { clock, dosage, minutes } from '../components/format';
import { isTimed, stepSeconds, totalSeconds, type WorkStep } from '../player/player';
import { beep, useRoutinePlayer } from '../player/useRoutinePlayer';

export function PlayerPage() {
  const { routineId = '' } = useParams();
  const routine = getRoutine(routineId);
  const [started, setStarted] = useState(false);
  const [sound, setSound] = useState(true);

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
          {routine.items.length} exercises · about {minutes(totalSeconds(routine))}. Timed holds and rests run on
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

function Player({ routine, sound, onSoundChange }: { routine: Routine; sound: boolean; onSoundChange: (v: boolean) => void }) {
  const { state, dispatch } = useRoutinePlayer(routine, sound);
  const { steps, index, status, remaining } = state;
  const step = steps[index];
  const work = step.kind === 'work' ? step : step.next;
  const workSteps = steps.filter((s) => s.kind === 'work');
  const workIndex = workSteps.indexOf(work);

  if (status === 'done') {
    return (
      <section className="player-done card">
        <h1>Nice work! 🎉</h1>
        <p className="lead">You finished {routine.name}.</p>
        <div className="row">
          <button className="btn btn-primary" onClick={() => dispatch({ type: 'restart' })}>
            Do it again
          </button>
          <Link className="btn btn-ghost" to="/routines">
            Back to routines
          </Link>
        </div>
      </section>
    );
  }

  const timed = isTimed(step);
  const total = stepSeconds(step);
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
              <span className="reps-count">{step.kind === 'work' ? step.amount : ''}</span>
              <span className="muted">reps{work.side ? ' on this side' : ''}</span>
            </div>
          )}

          {isRest ? (
            <p className="muted small">{dosage(work.exercise.mode, work.amount, false)} · {work.exercise.summary}</p>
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
            {timed ? (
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
