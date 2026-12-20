import { describe, expect, it } from 'vitest';
import { exercises } from './data/exercises';
import { routines } from './data/routines';
import { animations, type AnimationId } from './figure/animations';
import { FLOOR_Y, LIMB_RADIUS, place, poseAt, solve } from './figure/kinematics';
import { buildSteps, initPlayer, playerReducer, type PlayerState } from './player/player';

describe('data', () => {
  it('has unique exercise ids with an existing animation', () => {
    expect(new Set(exercises.map((e) => e.id)).size).toBe(exercises.length);
    for (const e of exercises) expect(animations[e.animation], e.id).toBeDefined();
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

  it('keeps every animation frame inside the drawing', () => {
    for (const id of Object.keys(animations) as AnimationId[]) {
      const def = animations[id];
      for (let p = 0; p < 1; p += 0.05) {
        const sk = place(solve(poseAt(def.keyframes, p, def.view), def.view), def.anchor);
        for (const [x, y] of Object.values(sk)) {
          expect(x, id).toBeGreaterThan(0);
          expect(x, id).toBeLessThan(200);
          expect(y, id).toBeGreaterThan(0);
          expect(y, id).toBeLessThanOrEqual(FLOOR_Y);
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
