import { useEffect, useMemo, useReducer, useRef } from 'react';
import type { Routine } from '../data/types';
import { getPrefs, newId, saveLogEntries, type LogEntry } from '../store/store';
import { buildSteps, initPlayer, playerReducer } from './player';

let audioCtx: AudioContext | null = null;

/** A short beep through Web Audio; silently does nothing where audio is unavailable. */
export function beep(freq = 880, ms = 120) {
  try {
    audioCtx ??= new AudioContext();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + ms / 1000);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + ms / 1000);
  } catch {
    /* audio not available */
  }
}

/** Keep the screen awake while `active`, where the Wake Lock API exists. */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let cancelled = false;
    const acquire = () =>
      navigator.wakeLock
        .request('screen')
        .then((l) => {
          if (cancelled) l.release();
          else lock = l;
        })
        .catch(() => {});
    acquire();
    const onVisible = () => document.visibilityState === 'visible' && acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      lock?.release().catch(() => {});
    };
  }, [active]);
}

export function useRoutinePlayer(routine: Routine, sound: boolean) {
  // Personal targets are read once when the routine starts.
  const steps = useMemo(() => buildSteps(routine, getPrefs()), [routine]);
  const [state, dispatch] = useReducer(playerReducer, steps, initPlayer);
  const running = state.status === 'running';

  // Save every finished set to the log as soon as it is done.
  const session = useRef({ id: newId(), times: {} as Record<number, string> });
  useEffect(() => {
    const indexes = Object.keys(state.results).map(Number);
    if (indexes.length === 0) {
      session.current = { id: newId(), times: {} }; // a fresh start or restart
      return;
    }
    const entries: LogEntry[] = indexes.map((i) => {
      const step = state.steps[i];
      if (step.kind !== 'work') throw new Error('results only hold work steps');
      session.current.times[i] ??= new Date().toISOString();
      return {
        id: `${session.current.id}-${i}`,
        at: session.current.times[i],
        exerciseId: step.exercise.id,
        routineId: routine.id,
        mode: step.exercise.mode,
        amount: state.results[i].amount,
        weight: state.results[i].weight,
        side: step.side,
      };
    });
    saveLogEntries(entries);
  }, [state.results, state.steps, routine.id]);

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      dispatch({ type: 'tick', seconds: (now - last) / 1000 });
      last = now;
    }, 200);
    return () => window.clearInterval(id);
  }, [running]);

  // Sound cues: a high beep when a step starts, short ticks for the last 3 seconds.
  const lastWhole = useRef<number | null>(null);
  useEffect(() => {
    if (!sound || state.status === 'paused') return;
    if (state.status === 'done') return beep(660, 400);
    beep(state.steps[state.index].kind === 'work' ? 990 : 660, 180);
  }, [state.index, state.status, state.steps, sound]);
  useEffect(() => {
    const whole = Math.ceil(state.remaining);
    if (sound && running && whole !== lastWhole.current && whole > 0 && whole <= 3) beep(520, 80);
    lastWhole.current = whole;
  }, [state.remaining, running, sound]);

  useWakeLock(running);

  return { state, dispatch };
}
