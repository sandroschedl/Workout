import type { AnimationId } from '../figure/animations';

export type Area = 'hip' | 'knee' | 'legs' | 'back' | 'chest' | 'shoulders' | 'core' | 'spine';

export const AREAS: Area[] = ['hip', 'knee', 'legs', 'back', 'chest', 'shoulders', 'core', 'spine'];

export type Category = 'mobility' | 'strength';

/**
 * How an exercise is dosed:
 * - `reps`: a number of repetitions, finished with a "Done" button.
 * - `hold`: a static position held for a number of seconds.
 * - `time`: continuous movement for a number of seconds.
 */
export type Mode = 'reps' | 'hold' | 'time';

export type Exercise = {
  id: string;
  name: string;
  area: Area;
  category: Category;
  level: 'easy' | 'medium' | 'hard';
  equipment: string;
  mode: Mode;
  /** Default reps (mode `reps`) or seconds (modes `hold` and `time`). */
  amount: number;
  /** True when each side (left and right) is trained separately. */
  perSide: boolean;
  summary: string;
  steps: string[];
  cues: string[];
  mistakes: string[];
  /** Easier to harder variations, including weighted ones. */
  progressions?: string[];
  animation: AnimationId;
};

export type RoutineItem = {
  exerciseId: string;
  sets: number;
  /** Overrides the exercise's default amount. */
  amount?: number;
  /** Rest after each set, in seconds. */
  rest: number;
};

export type Routine = {
  id: string;
  name: string;
  description: string;
  category: Category | 'mixed';
  items: RoutineItem[];
};
