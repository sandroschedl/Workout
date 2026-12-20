import type { Mode } from '../data/types';

export function dosage(mode: Mode, amount: number, perSide: boolean): string {
  const base = mode === 'reps' ? `${amount} reps` : mode === 'hold' ? `${amount} s hold` : `${amount} s`;
  return perSide ? `${base} per side` : base;
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function minutes(seconds: number): string {
  return `${Math.max(1, Math.round(seconds / 60))} min`;
}
