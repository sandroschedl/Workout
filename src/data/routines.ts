import type { Routine } from './types';

export const routines: Routine[] = [
  {
    id: 'hip-mobility',
    name: 'Hip Mobility Flow',
    description: 'Warm up and open the hips in every direction. About 12 minutes.',
    area: 'hip',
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
    area: 'knee',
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
    area: 'mixed',
    items: [
      { exerciseId: 'hip-flexor-stretch', sets: 1, rest: 10 },
      { exerciseId: 'glute-bridge', sets: 1, amount: 15, rest: 15 },
      { exerciseId: 'side-lying-abduction', sets: 1, rest: 10 },
      { exerciseId: 'seated-knee-extension', sets: 1, amount: 10, rest: 10 },
      { exerciseId: 'deep-squat-hold', sets: 1, rest: 0 },
    ],
  },
];

export function getRoutine(id: string): Routine | undefined {
  return routines.find((r) => r.id === id);
}
