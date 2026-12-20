import type { Routine } from './types';

export const routines: Routine[] = [
  {
    id: 'hip-mobility',
    name: 'Hip Mobility Flow',
    description: 'Warm up and open the hips in every direction. About 12 minutes.',
    category: 'mobility',
    items: [
      { exerciseId: 'leg-swing-front', sets: 1, rest: 10 },
      { exerciseId: 'leg-swing-side', sets: 1, rest: 10 },
      { exerciseId: 'hip-hinge', sets: 1, rest: 15 },
      { exerciseId: 'hip-flexor-stretch', sets: 1, rest: 10 },
      { exerciseId: 'cossack-squat', sets: 2, rest: 20 },
      { exerciseId: 'glute-bridge', sets: 2, rest: 20 },
      { exerciseId: 'deep-squat-hold', sets: 1, amount: 45, rest: 0 },
    ],
  },
  {
    id: 'knee-basics',
    name: 'Knee Strength Basics',
    description: 'Gentle range of motion first, then quad and single-leg strength. About 15 minutes.',
    category: 'strength',
    items: [
      { exerciseId: 'heel-slide', sets: 1, rest: 10 },
      { exerciseId: 'straight-leg-raise', sets: 2, rest: 20 },
      { exerciseId: 'seated-knee-extension', sets: 2, rest: 20 },
      { exerciseId: 'wall-sit', sets: 2, rest: 30 },
      { exerciseId: 'step-up', sets: 2, rest: 30 },
      { exerciseId: 'split-squat', sets: 2, rest: 0 },
    ],
  },
  {
    id: 'desk-break',
    name: 'Desk Break Hip Opener',
    description: 'A short reset for stiff hips after sitting. About 7 minutes.',
    category: 'mixed',
    items: [
      { exerciseId: 'hip-flexor-stretch', sets: 1, rest: 10 },
      { exerciseId: 'glute-bridge', sets: 1, amount: 15, rest: 15 },
      { exerciseId: 'side-lying-abduction', sets: 1, rest: 10 },
      { exerciseId: 'seated-knee-extension', sets: 1, amount: 10, rest: 10 },
      { exerciseId: 'deep-squat-hold', sets: 1, rest: 0 },
    ],
  },
  {
    id: 'pull-day',
    name: 'Calisthenics Pull Day',
    description: 'Back and biceps on the bar, finished with hanging core work. About 25 minutes.',
    category: 'strength',
    items: [
      { exerciseId: 'shoulder-dislocates', sets: 1, rest: 15 },
      { exerciseId: 'scap-pull-up', sets: 2, rest: 45 },
      { exerciseId: 'pull-up', sets: 4, rest: 120 },
      { exerciseId: 'inverted-row', sets: 3, rest: 90 },
      { exerciseId: 'hanging-knee-raise', sets: 3, rest: 60 },
      { exerciseId: 'dead-hang', sets: 1, rest: 0 },
    ],
  },
  {
    id: 'push-day',
    name: 'Calisthenics Push Day',
    description: 'Dips, push-ups and pike push-ups for chest, shoulders and triceps. About 25 minutes.',
    category: 'strength',
    items: [
      { exerciseId: 'wall-slides', sets: 1, rest: 15 },
      { exerciseId: 'dip', sets: 4, rest: 120 },
      { exerciseId: 'pike-push-up', sets: 3, rest: 90 },
      { exerciseId: 'push-up', sets: 3, rest: 90 },
      { exerciseId: 'l-sit', sets: 3, rest: 60 },
    ],
  },
  {
    id: 'leg-day',
    name: 'Single-Leg Strength',
    description: 'Mobility warm-up, then split squats and step-ups. Add dumbbells or a vest to progress. About 25 minutes.',
    category: 'strength',
    items: [
      { exerciseId: 'knee-to-wall', sets: 1, rest: 10 },
      { exerciseId: 'cossack-squat', sets: 1, rest: 30 },
      { exerciseId: 'bulgarian-split-squat', sets: 3, rest: 90 },
      { exerciseId: 'split-squat', sets: 2, rest: 75 },
      { exerciseId: 'step-up', sets: 2, rest: 60 },
      { exerciseId: 'wall-sit', sets: 1, amount: 45, rest: 0 },
    ],
  },
  {
    id: 'core',
    name: 'Calisthenics Core',
    description: 'Hollow body, hanging raises and L-sits. About 12 minutes.',
    category: 'strength',
    items: [
      { exerciseId: 'hollow-hold', sets: 3, rest: 30 },
      { exerciseId: 'hanging-knee-raise', sets: 3, rest: 60 },
      { exerciseId: 'l-sit', sets: 3, rest: 60 },
    ],
  },
  {
    id: 'upper-mobility',
    name: 'Shoulder & Spine Mobility',
    description: 'Open up the shoulders, upper back and calves. Good on rest days or before upper-body training. About 10 minutes.',
    category: 'mobility',
    items: [
      { exerciseId: 'shoulder-dislocates', sets: 1, rest: 10 },
      { exerciseId: 'wall-slides', sets: 1, rest: 10 },
      { exerciseId: 'dead-hang', sets: 2, rest: 30 },
      { exerciseId: 'cobra', sets: 1, rest: 10 },
      { exerciseId: 'downward-dog', sets: 2, rest: 15 },
      { exerciseId: 'knee-to-wall', sets: 1, rest: 0 },
    ],
  },
];

export function getRoutine(id: string): Routine | undefined {
  return routines.find((r) => r.id === id);
}
