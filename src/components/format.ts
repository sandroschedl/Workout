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

export function amountLabel(mode: Mode, amount: number): string {
  return mode === 'reps' ? `${amount} reps` : `${amount} s`;
}

export function weightLabel(weight?: number): string {
  return weight ? `+${weight} kg` : '';
}

export function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

export function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}
