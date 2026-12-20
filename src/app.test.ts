import { describe, expect, it } from 'vitest';
import { exercises } from './data/exercises';
import { routines } from './data/routines';
import { animations, frameAt, viewBoxOf, type AnimationDef, type AnimationId } from './figure/animations';
import { FLOOR_Y, LIMB_RADIUS, place, poseAt, solve } from './figure/kinematics';
import { buildSteps, initPlayer, playerReducer, type PlayerState } from './player/player';
import { bestEntry, upsertEntries, type LogEntry } from './store/store';

describe('data', () => {
  it('has unique exercise ids with an existing animation', () => {
    expect(new Set(exercises.map((e) => e.id)).size).toBe(exercises.length);
    for (const e of exercises) expect(animations[e.animation], e.id).toBeDefined();
  });

  it('gives weighted or harder options for the calisthenics strength exercises', () => {
    for (const id of ['pull-up', 'dip', 'push-up', 'bulgarian-split-squat', 'split-squat']) {
      const ex = exercises.find((e) => e.id === id)!;
      expect(ex.progressions?.length, id).toBeGreaterThanOrEqual(3);
      expect(ex.progressions!.some((p) => /weight|vest|dumbbell|plate/i.test(p)), id).toBe(true);
    }
  });

  it('only references existing exercises in routines', () => {
    const ids = new Set(exercises.map((e) => e.id));
    for (const r of routines) for (const i of r.items) expect(ids.has(i.exerciseId), `${r.id}: ${i.exerciseId}`).toBe(true);
  });
});

describe('kinematics', () => {
  it('interpolates halfway between two keyframes', () => {
    const kf = [
      { at: 0, pose: { hipN: 0 } },
      { at: 0.5, pose: { hipN: 90 } },
    ];
    expect(poseAt(kf, 0, 'side').hipN).toBe(0);
    expect(poseAt(kf, 0.25, 'side').hipN).toBeCloseTo(45);
    expect(poseAt(kf, 0.5, 'side').hipN).toBe(90);
    expect(poseAt(kf, 0.75, 'side').hipN).toBeCloseTo(45); // loops back
  });

  it('stands the base pose upright on the floor', () => {
    const sk = place(solve(poseAt([{ at: 0, pose: {} }], 0, 'side'), 'side'), { x: 'pelvis', at: [100] });
    expect(sk.ankleN[1]).toBeCloseTo(FLOOR_Y - LIMB_RADIUS);
    expect(sk.head[1]).toBeLessThan(sk.pelvis[1]);
    expect(sk.pelvis[0]).toBe(100);
  });

  it('keeps every animation frame inside the drawing and above the floor', () => {
    for (const id of Object.keys(animations) as AnimationId[]) {
      const def: AnimationDef = animations[id];
      const [vx, vy, vw, vh] = viewBoxOf(def);
      for (let p = 0; p < 1; p += 0.05) {
        for (const [x, y] of Object.values(frameAt(def, p))) {
          expect(x, id).toBeGreaterThan(vx);
          expect(x, id).toBeLessThan(vx + vw);
          expect(y, id).toBeGreaterThan(vy);
          expect(y, id).toBeLessThan(vy + vh);
          if (def.floor !== false) expect(y, id).toBeLessThanOrEqual(FLOOR_Y);
        }
      }
    }
  });

  it('keeps pinned hands and feet on their targets', () => {
    const ends = { armN: 'handN', armF: 'handF', legN: 'ankleN', legF: 'ankleF' } as const;
    for (const id of Object.keys(animations) as AnimationId[]) {
      const def: AnimationDef = animations[id];
      for (const ik of def.ik ?? []) {
        for (let p = 0; p < 1; p += 0.05) {
          const [x, y] = frameAt(def, p)[ends[ik.limb]];
          expect(Math.hypot(x - ik.target[0], y - ik.target[1]), `${id} ${ik.limb} at ${p.toFixed(2)}`).toBeLessThan(2);
        }
      }
    }
  });
});

describe('player', () => {
  const routine = routines.find((r) => r.id === 'knee-basics')!;

  it('starts with a get-ready countdown and alternates work and rest', () => {
    const steps = buildSteps(routine);
    expect(steps[0]).toMatchObject({ kind: 'rest', label: 'Get ready' });
    expect(steps[1]).toMatchObject({ kind: 'work', side: 'right' });
    expect(steps[2]).toMatchObject({ kind: 'rest', label: 'Switch sides' });
    expect(steps[3]).toMatchObject({ kind: 'work', side: 'left' });
    expect(steps.at(-1)?.kind).toBe('work');
    for (let i = 1; i < steps.length; i++) expect(steps[i].kind === 'rest' && steps[i - 1].kind === 'rest').toBe(false);
  });

  it('counts sets and sides', () => {
    const work = buildSteps(routine).filter((s) => s.kind === 'work');
    const expected = routine.items.reduce((n, i) => {
      const perSide = exercises.find((e) => e.id === i.exerciseId)!.perSide;
      return n + i.sets * (perSide ? 2 : 1);
    }, 0);
    expect(work).toHaveLength(expected);
  });

  it('runs timed steps down, waits on rep steps, and finishes', () => {
    let s: PlayerState = initPlayer(buildSteps(routine));
    expect(s.remaining).toBe(5);
    s = playerReducer(s, { type: 'tick', seconds: 2 });
    expect(s.remaining).toBe(3);
    s = playerReducer(s, { type: 'pause' });
    s = playerReducer(s, { type: 'tick', seconds: 10 });
    expect(s.index).toBe(0);
    s = playerReducer(s, { type: 'resume' });
    s = playerReducer(s, { type: 'tick', seconds: 3 });
    expect(s.index).toBe(1); // heel slides: reps
    s = playerReducer(s, { type: 'tick', seconds: 100 });
    expect(s.index).toBe(1); // reps wait for "Done"
    s = playerReducer(s, { type: 'next' });
    expect(s.steps[s.index]).toMatchObject({ kind: 'rest', label: 'Switch sides' });
    s = playerReducer(s, { type: 'prev' });
    expect(s.index).toBe(1);

    while (s.status !== 'done') s = playerReducer(s, { type: 'next' });
    expect(s.status).toBe('done');
    s = playerReducer(s, { type: 'restart' });
    expect(s).toMatchObject({ index: 0, status: 'running' });
  });
});

describe('personal targets and logging', () => {
  const core = routines.find((r) => r.id === 'core')!; // hollow hold (hold), knee raise (reps), L-sit (hold)

  it('uses personal amount, sets and weight in routines', () => {
    const steps = buildSteps(core, { 'l-sit': { amount: 25, sets: 2, weight: 2.5 } });
    const lsit = steps.filter((s) => s.kind === 'work' && s.exercise.id === 'l-sit');
    expect(lsit).toHaveLength(2);
    expect(lsit[0]).toMatchObject({ amount: 25, weight: 2.5, sets: 2 });
    const hollow = steps.find((s) => s.kind === 'work' && s.exercise.id === 'hollow-hold');
    expect(hollow).toMatchObject({ amount: 20, weight: undefined }); // untouched default
  });

  it('records holds, early stops, extensions and reps', () => {
    let s = initPlayer(buildSteps(core, { 'hollow-hold': { amount: 30 } }));
    s = playerReducer(s, { type: 'tick', seconds: 5 }); // get ready
    expect(s.steps[s.index]).toMatchObject({ kind: 'work', amount: 30 });
    s = playerReducer(s, { type: 'tick', seconds: 30 }); // full hold
    expect(s.results[1]).toEqual({ amount: 30, weight: undefined });

    s = playerReducer(s, { type: 'next' }); // skip rest
    s = playerReducer(s, { type: 'extend', seconds: 10 });
    s = playerReducer(s, { type: 'tick', seconds: 37 });
    s = playerReducer(s, { type: 'next' }); // stop early after 37 of 40 s
    expect(s.results[3].amount).toBe(37);

    s = playerReducer(s, { type: 'next' }); // rest
    s = playerReducer(s, { type: 'next' }); // third hollow set skipped at once: nothing logged
    expect(s.results[5]).toBeUndefined();

    const isRepStep = (st: PlayerState) => {
      const step = st.steps[st.index];
      return step.kind === 'work' && step.exercise.mode === 'reps';
    };
    while (!isRepStep(s)) s = playerReducer(s, { type: 'next' });
    const repIndex = s.index;
    s = playerReducer(s, { type: 'setReps', reps: 7 });
    s = playerReducer(s, { type: 'setWeight', weight: 5 });
    s = playerReducer(s, { type: 'next' });
    expect(s.results[repIndex]).toEqual({ amount: 7, weight: 5 });

    // Going back shows the logged values and redoing replaces them.
    s = playerReducer(s, { type: 'prev' });
    expect(s).toMatchObject({ index: repIndex, reps: 7, weight: 5 });
    s = playerReducer(s, { type: 'setReps', reps: 9 });
    s = playerReducer(s, { type: 'next' });
    expect(s.results[repIndex].amount).toBe(9);
  });

  it('upserts log entries and finds the best one', () => {
    const e = (id: string, amount: number, weight?: number): LogEntry => ({
      id, at: `2026-01-0${id}T10:00:00Z`, exerciseId: 'pull-up', mode: 'reps', amount, weight,
    });
    const log = upsertEntries([e('1', 5), e('2', 8)], [e('2', 6), e('3', 4, 10)]);
    expect(log.map((x) => [x.id, x.amount])).toEqual([['1', 5], ['2', 6], ['3', 4]]);
    expect(bestEntry(log)?.id).toBe('3'); // weighted beats more reps
    expect(bestEntry([e('1', 5), e('2', 8)])?.id).toBe('2');
  });
});
