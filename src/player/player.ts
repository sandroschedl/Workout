import { getExercise } from '../data/exercises';
import type { Exercise, Routine } from '../data/types';
import { targetAmount, type Prefs } from '../store/store';

export type WorkStep = {
  kind: 'work';
  exercise: Exercise;
  set: number;
  sets: number;
  side?: 'right' | 'left';
  /** Target reps, or seconds for hold/time exercises. */
  amount: number;
  /** Planned added weight in kg. */
  weight?: number;
};

export type RestStep = {
  kind: 'rest';
  label: string;
  seconds: number;
  next: WorkStep;
};

export type Step = WorkStep | RestStep;

export const GET_READY_SECONDS = 5;
export const SWITCH_SIDE_SECONDS = 5;
/** Rough time per repetition, used for duration estimates only. */
export const SECONDS_PER_REP = 3;

export function isTimed(step: Step): boolean {
  return step.kind === 'rest' || step.exercise.mode !== 'reps';
}

export function stepSeconds(step: Step): number {
  if (step.kind === 'rest') return step.seconds;
  return step.exercise.mode === 'reps' ? step.amount * SECONDS_PER_REP : step.amount;
}

/** Flatten a routine into the ordered list of work and rest steps the player walks through. */
export function buildSteps(routine: Routine, prefs: Prefs = {}): Step[] {
  const work: { step: WorkStep; restAfter: number }[] = [];
  routine.items.forEach((item, itemIndex) => {
    const exercise = getExercise(item.exerciseId);
    const pref = prefs[exercise.id] ?? {};
    const amount = targetAmount(exercise, prefs, item.amount);
    const sets = pref.sets ?? item.sets;
    const weight = pref.weight || undefined;
    const isLastItem = itemIndex === routine.items.length - 1;
    for (let set = 1; set <= sets; set++) {
      const sides: (WorkStep['side'] | undefined)[] = exercise.perSide ? ['right', 'left'] : [undefined];
      sides.forEach((side, sideIndex) => {
        const lastSide = sideIndex === sides.length - 1;
        const restAfter = !lastSide ? SWITCH_SIDE_SECONDS : set < sets || !isLastItem ? item.rest : 0;
        work.push({ step: { kind: 'work', exercise, set, sets, side, amount, weight }, restAfter });
      });
    }
  });

  const steps: Step[] = [];
  if (work.length) steps.push({ kind: 'rest', label: 'Get ready', seconds: GET_READY_SECONDS, next: work[0].step });
  work.forEach(({ step, restAfter }, i) => {
    steps.push(step);
    const next = work[i + 1]?.step;
    if (next && restAfter > 0) {
      const label = next.exercise === step.exercise && next.set === step.set ? 'Switch sides' : 'Rest';
      steps.push({ kind: 'rest', label, seconds: restAfter, next });
    }
  });
  return steps;
}

export function totalSeconds(routine: Routine, prefs: Prefs = {}): number {
  return buildSteps(routine, prefs).reduce((sum, s) => sum + stepSeconds(s), 0);
}

export type PlayerStatus = 'running' | 'paused' | 'done';

/** What was actually done in one work step. */
export type SetResult = { amount: number; weight?: number };

export type PlayerState = {
  steps: Step[];
  index: number;
  /** Seconds left in the current timed step (0 for rep steps). */
  remaining: number;
  status: PlayerStatus;
  /** Editable values for the current work step: reps done and added weight. */
  reps: number;
  weight?: number;
  /** Seconds added to the current hold with "+10 s". */
  extra: number;
  /** Results by step index; going back and redoing a set replaces its result. */
  results: Record<number, SetResult>;
};

export type PlayerAction =
  | { type: 'tick'; seconds: number }
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'restart' }
  | { type: 'setReps'; reps: number }
  | { type: 'setWeight'; weight?: number }
  | { type: 'extend'; seconds: number };

function enter(state: PlayerState, index: number): PlayerState {
  if (index >= state.steps.length) return { ...state, index: state.steps.length - 1, remaining: 0, status: 'done' };
  const i = Math.max(0, index);
  const step = state.steps[i];
  const prev = state.results[i];
  return {
    ...state,
    index: i,
    remaining: isTimed(step) ? stepSeconds(step) : 0,
    extra: 0,
    status: state.status === 'done' ? 'running' : state.status,
    reps: step.kind === 'work' ? (prev?.amount ?? step.amount) : 0,
    weight: step.kind === 'work' ? (prev ? prev.weight : step.weight) : undefined,
  };
}

/** Record the current work step's result (if any work was done) before moving on. */
function finish(state: PlayerState, completed: boolean): PlayerState {
  const step = state.steps[state.index];
  if (step.kind !== 'work') return state;
  const planned = step.amount + state.extra;
  const amount = !isTimed(step) ? state.reps : completed ? planned : Math.round(planned - state.remaining);
  if (amount <= 0) return state;
  return { ...state, results: { ...state.results, [state.index]: { amount, weight: state.weight || undefined } } };
}

export function initPlayer(steps: Step[]): PlayerState {
  return enter({ steps, index: 0, remaining: 0, status: steps.length ? 'running' : 'done', reps: 0, extra: 0, results: {} }, 0);
}

export function playerReducer(state: PlayerState, action: PlayerAction): PlayerState {
  switch (action.type) {
    case 'tick': {
      if (state.status !== 'running' || !isTimed(state.steps[state.index])) return state;
      const remaining = state.remaining - action.seconds;
      return remaining <= 0 ? enter(finish(state, true), state.index + 1) : { ...state, remaining };
    }
    case 'next':
      return state.status === 'done' ? state : enter(finish(state, false), state.index + 1);
    case 'prev': {
      // Jump back to the previous exercise, skipping over rests.
      let i = state.index - 1;
      while (i > 0 && state.steps[i].kind === 'rest') i--;
      return enter({ ...state, status: state.status === 'done' ? 'running' : state.status }, i);
    }
    case 'pause':
      return state.status === 'running' ? { ...state, status: 'paused' } : state;
    case 'resume':
      return state.status === 'paused' ? { ...state, status: 'running' } : state;
    case 'restart':
      return initPlayer(state.steps);
    case 'setReps':
      return { ...state, reps: Math.max(0, Math.round(action.reps)) };
    case 'extend':
      return isTimed(state.steps[state.index])
        ? { ...state, remaining: state.remaining + action.seconds, extra: state.extra + action.seconds }
        : state;
    case 'setWeight':
      return { ...state, weight: action.weight && action.weight > 0 ? action.weight : undefined };
  }
}
