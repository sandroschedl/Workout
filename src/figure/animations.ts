import { FLOOR_Y, LIMB_RADIUS, type Anchor, type JointName, type Keyframe, type Pose, type View } from './kinematics';

export type Prop =
  | { type: 'wall'; x: number; top: number }
  | { type: 'box'; x: number; y: number; w: number; h: number }
  | { type: 'chair'; x: number; seatY: number; w: number; backH: number };

export type AnimationDef = {
  view: View;
  /** Length of one loop in milliseconds. */
  duration: number;
  keyframes: Keyframe[];
  anchor: Anchor;
  props?: Prop[];
  /** Joints drawn with a pulsing accent ring: where the exercise is felt. */
  highlight: JointName[];
  /** Draw the far-side limbs lighter in the front view too (e.g. side-lying). */
  fadeFar?: boolean;
};

type P = Partial<Pose>;

const handsOnHipsSide: P = { shN: -25, elN: 72, shF: -25, elF: 72 };
const handsOnHipsFront: P = { shN: 30, elN: -73, shF: -30, elF: 73 };
const supine: P = { rot: -90, neck: 35, shN: 0, elN: 0, shF: 0, elF: 0 };
const hookLyingFar: P = { hipF: 45, kneeF: 90, footF: 0 };

/** Hold `pose` from `from` to `to`, used to build "move – hold – return" loops. */
const hold = (from: number, to: number, pose: P): Keyframe[] => [
  { at: from, pose },
  { at: to, pose },
];

export const animations = {
  legSwingFront: {
    view: 'side',
    duration: 2400,
    anchor: { x: 'ankleF', at: [92] },
    highlight: ['hipN'],
    keyframes: [
      { at: 0, pose: { ...handsOnHipsSide, hipN: -30, kneeN: 10 } },
      { at: 0.5, pose: { ...handsOnHipsSide, hipN: 60, kneeN: 5 } },
    ],
  },

  legSwingSide: {
    view: 'front',
    duration: 2400,
    anchor: { x: 'ankleF', at: [88] },
    highlight: ['hipN'],
    keyframes: [
      { at: 0, pose: { ...handsOnHipsFront, hipN: 42 } },
      { at: 0.5, pose: { ...handsOnHipsFront, hipN: -22 } },
    ],
  },

  hipFlexorStretch: {
    view: 'side',
    duration: 6000,
    anchor: { x: 'ankleN', at: [128] },
    highlight: ['hipF'],
    keyframes: (() => {
      const start: P = { hipN: 90, kneeN: 90, hipF: -10, kneeF: 80, footF: -90, shN: 30, elN: 30, shF: 175, elF: 0 };
      const stretch: P = { hipN: 89, kneeN: 109, hipF: -25, kneeF: 65, footF: -90, torso: -5, shN: 30, elN: 30, shF: 168, elF: 0 };
      return [{ at: 0, pose: start }, ...hold(0.35, 0.75, stretch)];
    })(),
  },

  deepSquat: {
    view: 'side',
    duration: 6000,
    anchor: { x: 'ankleN', at: [100] },
    highlight: ['hipN'],
    keyframes: (() => {
      const stand: P = { torso: 3, hipN: 3, kneeN: 3, hipF: 3, kneeF: 3, shN: 5, elN: 10, shF: 5, elF: 10 };
      const squat: P = { torso: 30, hipN: 115, kneeN: 140, hipF: 115, kneeF: 140, shN: 80, elN: 5, shF: 75, elF: 5 };
      return [{ at: 0, pose: stand }, ...hold(0.3, 0.75, squat)];
    })(),
  },

  hipHinge: {
    view: 'side',
    duration: 4000,
    anchor: { x: 'ankleN', at: [105] },
    highlight: ['hipN'],
    keyframes: (() => {
      const stand: P = { shN: 0, elN: 0, shF: 0, elF: 0 };
      const hinge: P = { torso: 75, hipN: 15, kneeN: 15, hipF: 15, kneeF: 15, shN: 0, elN: 0, shF: 0, elF: 0 };
      return [{ at: 0, pose: stand }, ...hold(0.4, 0.55, hinge)];
    })(),
  },

  gluteBridge: {
    view: 'side',
    duration: 4000,
    anchor: { x: 'ankleN', at: [150] },
    highlight: ['hipN'],
    keyframes: (() => {
      const down: P = { ...supine, hipN: 45, kneeN: 90, footN: 0, ...hookLyingFar };
      const up: P = { ...supine, torso: -24, neck: 59, hipN: 24, kneeN: 91, footN: 0, hipF: 24, kneeF: 91, footF: 0 };
      return [{ at: 0, pose: down }, ...hold(0.35, 0.6, up)];
    })(),
  },

  sideLyingAbduction: {
    view: 'front',
    duration: 3000,
    anchor: { x: 'pelvis', at: [112] },
    highlight: ['hipN'],
    fadeFar: true,
    keyframes: (() => {
      const lying: P = { rot: -90, hipN: 0, hipF: 0, shN: 28, elN: -55, shF: 180, elF: 0 };
      return [{ at: 0, pose: lying }, ...hold(0.4, 0.55, { ...lying, hipN: 38 })];
    })(),
  },

  cossackSquat: {
    view: 'front',
    duration: 7000,
    anchor: { x: 'feetMid', at: [100] },
    highlight: ['hipN', 'hipF'],
    keyframes: (() => {
      const arms: P = { shN: 20, elN: -150, shF: -20, elF: 150 };
      const center: P = { ...arms, hipN: 40, hipF: -40 };
      const right: P = { ...arms, hipN: 75, kneeN: 75, hipF: -55 };
      const left: P = { ...arms, hipN: 55, hipF: -75, kneeF: -75 };
      return [
        { at: 0, pose: center },
        ...hold(0.18, 0.32, right),
        { at: 0.5, pose: center },
        ...hold(0.68, 0.82, left),
      ];
    })(),
  },

  wallSit: {
    view: 'side',
    duration: 6000,
    anchor: { x: 'ankleN', at: [112] },
    props: [{ type: 'wall', x: 66, top: 30 }],
    highlight: ['kneeN'],
    keyframes: (() => {
      const top: P = { hipN: 60, kneeN: 55, hipF: 60, kneeF: 55, shN: 40, elN: 35, shF: 40, elF: 35 };
      const bottom: P = { hipN: 90, kneeN: 90, hipF: 90, kneeF: 90, shN: 50, elN: 40, shF: 50, elF: 40 };
      return [{ at: 0, pose: top }, ...hold(0.3, 0.8, bottom)];
    })(),
  },

  stepUp: {
    view: 'side',
    duration: 4500,
    anchor: { x: 'ankleN', y: 'ankleN', at: [118, FLOOR_Y - 34 - LIMB_RADIUS] },
    props: [{ type: 'box', x: 106, y: FLOOR_Y - 34, w: 60, h: 34 }],
    highlight: ['kneeN'],
    keyframes: (() => {
      const low: P = { torso: 15, hipN: 70, kneeN: 90, hipF: -10, kneeF: 0, footF: 80, shN: -20, elN: 20, shF: 25, elF: 20 };
      const high: P = { torso: 0, hipN: 0, kneeN: 0, hipF: 70, kneeF: 85, shN: 25, elN: 20, shF: -20, elF: 20 };
      return [{ at: 0, pose: low }, ...hold(0.4, 0.6, high)];
    })(),
  },

  straightLegRaise: {
    view: 'side',
    duration: 3500,
    anchor: { x: 'pelvis', at: [78] },
    highlight: ['kneeN'],
    keyframes: (() => {
      const flat: P = { ...supine, ...hookLyingFar };
      return [{ at: 0, pose: flat }, ...hold(0.4, 0.55, { ...flat, hipN: 45 })];
    })(),
  },

  heelSlide: {
    view: 'side',
    duration: 4000,
    anchor: { x: 'pelvis', at: [78] },
    highlight: ['kneeN'],
    keyframes: (() => {
      const straight: P = { ...supine };
      const mid: P = { ...supine, hipN: 30, kneeN: 60, footN: 45 };
      const bent: P = { ...supine, hipN: 60, kneeN: 115, footN: 0 };
      return [{ at: 0, pose: straight }, { at: 0.22, pose: mid }, ...hold(0.42, 0.6, bent), { at: 0.8, pose: mid }];
    })(),
  },

  seatedKneeExtension: {
    view: 'side',
    duration: 3500,
    anchor: { x: 'pelvis', at: [82] },
    props: [{ type: 'chair', x: 70, seatY: FLOOR_Y - 37, w: 42, backH: 52 }],
    highlight: ['kneeN'],
    keyframes: (() => {
      const seated: P = { hipN: 90, kneeN: 90, hipF: 90, kneeF: 90, shN: 12, elN: 8, shF: 12, elF: 8 };
      return [{ at: 0, pose: seated }, ...hold(0.35, 0.6, { ...seated, kneeN: 5, footN: 170 })];
    })(),
  },

  splitSquat: {
    view: 'side',
    duration: 4000,
    anchor: { x: 'ankleN', at: [128] },
    highlight: ['kneeN'],
    keyframes: (() => {
      const top: P = { ...handsOnHipsSide, hipN: 25, kneeN: 5, hipF: -25, kneeF: 30, footF: 50 };
      const bottom: P = { ...handsOnHipsSide, hipN: 90, kneeN: 90, hipF: -10, kneeF: 90, footF: 57 };
      return [{ at: 0, pose: top }, ...hold(0.4, 0.55, bottom)];
    })(),
  },
} satisfies Record<string, AnimationDef>;

export type AnimationId = keyof typeof animations;

export function getAnimation(id: AnimationId): AnimationDef {
  return animations[id] as AnimationDef;
}
