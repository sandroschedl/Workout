import {
  FLOOR_Y,
  LIMB_RADIUS,
  VIEW_H,
  VIEW_W,
  applyIK,
  place,
  poseAt,
  solve,
  type Anchor,
  type IK,
  type JointName,
  type Keyframe,
  type Pose,
  type Skeleton,
  type View,
} from './kinematics';

export type Prop =
  | { type: 'wall'; x: number; top: number }
  | { type: 'box'; x: number; y: number; w: number; h: number }
  | { type: 'chair'; x: number; seatY: number; w: number; backH: number }
  /** A pull-up bar: a circle seen end-on (side view), or a line `w` wide (front view). */
  | { type: 'bar'; x: number; y: number; w?: number }
  /** Dip bars seen from the side, with posts down to the floor. */
  | { type: 'parallelBars'; x1: number; x2: number; y: number };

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
  /** Limbs pinned to fixed points (hands on a bar or the floor, a foot on a bench). */
  ik?: IK[];
  /** Draw the floor line (default true). */
  floor?: boolean;
  /** Draw a stick held in the hands (seen end-on). */
  stick?: boolean;
  /** Custom square viewBox [x, y, w, h], e.g. to fit a figure hanging from a bar. */
  viewBox?: [number, number, number, number];
};

/** Contact height: a joint touching the floor sits this high. */
const F = FLOOR_Y - LIMB_RADIUS;
/** View for figures hanging from a bar: a little zoomed out so head and feet fit. */
const HANG_VIEW: [number, number, number, number] = [-15, -20, 230, 230];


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

  // ------------------------------------------------------------ Calisthenics strength
  pullUp: {
    view: 'front',
    duration: 3600,
    anchor: { x: 'pelvis', y: 'chest', at: [100, 70] },
    props: [{ type: 'bar', x: 100, y: 14, w: 130 }],
    floor: false,
    viewBox: HANG_VIEW,
    ik: [
      { limb: 'armN', target: [134, 14], bend: 1 },
      { limb: 'armF', target: [66, 14], bend: -1 },
    ],
    highlight: ['shoulderN', 'shoulderF'],
    keyframes: (() => {
      const hang: P = { shrug: 7, hipN: 2, hipF: -2, footN: 30, footF: -30 };
      const top: P = { shrug: -2, dy: -46, hipN: 6, hipF: -6, kneeN: 0, footN: 30, footF: -30 };
      return [{ at: 0, pose: hang }, ...hold(0.38, 0.5, top)];
    })(),
  },

  scapPullUp: {
    view: 'front',
    duration: 2600,
    anchor: { x: 'pelvis', y: 'chest', at: [100, 70] },
    props: [{ type: 'bar', x: 100, y: 14, w: 130 }],
    floor: false,
    viewBox: HANG_VIEW,
    ik: [
      { limb: 'armN', target: [134, 14], bend: 1 },
      { limb: 'armF', target: [66, 14], bend: -1 },
    ],
    highlight: ['shoulderN', 'shoulderF'],
    keyframes: (() => {
      const passive: P = { shrug: 7, hipN: 2, hipF: -2, footN: 30, footF: -30 };
      return [{ at: 0, pose: passive }, ...hold(0.4, 0.6, { ...passive, shrug: -3, dy: -10 })];
    })(),
  },

  invertedRow: {
    view: 'side',
    duration: 3500,
    anchor: { x: 'ankleN', y: 'ankleN', at: [170, F] },
    props: [{ type: 'bar', x: 75, y: F - 100 }],
    ik: [
      { limb: 'armN', target: [75, F - 100], bend: -1 },
      { limb: 'armF', target: [75, F - 100], bend: -1 },
    ],
    highlight: ['shoulderN', 'elbowN'],
    keyframes: (() => {
      const low: P = { rot: -66.5, neck: 10, footN: 113, footF: 113 };
      const high: P = { rot: -50, neck: 10, footN: 130, footF: 130 };
      return [{ at: 0, pose: low }, ...hold(0.4, 0.55, high)];
    })(),
  },

  dip: {
    view: 'side',
    duration: 3500,
    anchor: { x: 'chest', y: 'chest', at: [98, 60] },
    props: [{ type: 'parallelBars', x1: 62, x2: 138, y: 112 }],
    ik: [
      { limb: 'armN', target: [100, 112], bend: 1 },
      { limb: 'armF', target: [100, 112], bend: 1 },
    ],
    highlight: ['shoulderN', 'elbowN'],
    keyframes: (() => {
      const legs: P = { hipN: 15, kneeN: 105, hipF: 15, kneeF: 105, footN: -60, footF: -60 };
      const top: P = { ...legs, torso: 8 };
      const bottom: P = { ...legs, torso: 28, dx: 10, dy: 20 };
      return [{ at: 0, pose: top }, ...hold(0.42, 0.52, bottom)];
    })(),
  },

  pushUp: {
    view: 'side',
    duration: 3000,
    anchor: { x: 'toeN', y: 'toeN', at: [30, F] },
    ik: [
      { limb: 'armN', target: [141, F], bend: 1 },
      { limb: 'armF', target: [141, F], bend: 1 },
    ],
    highlight: ['shoulderN', 'elbowN'],
    keyframes: [
      { at: 0, pose: { rot: 70, footN: 100, footF: 100 } },
      ...hold(0.45, 0.55, { rot: 80, footN: 110, footF: 110 }),
    ],
  },

  pikePushUp: {
    view: 'side',
    duration: 3500,
    anchor: { x: 'ankleN', y: 'ankleN', at: [50, F] },
    ik: [
      { limb: 'armN', target: [140, F], bend: -1 },
      { limb: 'armF', target: [140, F], bend: -1 },
    ],
    highlight: ['shoulderN'],
    keyframes: (() => {
      const legs: P = { hipN: -34.5, hipF: -34.5 };
      return [{ at: 0, pose: { ...legs, torso: 110 } }, ...hold(0.45, 0.55, { ...legs, torso: 150 })];
    })(),
  },

  bulgarianSplitSquat: {
    view: 'side',
    duration: 4000,
    anchor: { x: 'ankleN', y: 'ankleN', at: [140, F] },
    props: [{ type: 'box', x: 26, y: F - 37 + LIMB_RADIUS, w: 42, h: 37 - LIMB_RADIUS + 3.5 }],
    ik: [{ limb: 'legF', target: [57, F - 37], bend: 1 }],
    highlight: ['kneeN', 'hipN'],
    keyframes: (() => {
      const top: P = { ...handsOnHipsSide, torso: 5, hipN: 15, kneeN: 5, hipF: -57, kneeF: 12, footF: -90 };
      const bottom: P = { ...handsOnHipsSide, torso: 15, hipN: 85, kneeN: 85, hipF: -30, kneeF: 112, footF: -90 };
      return [{ at: 0, pose: top }, ...hold(0.42, 0.55, bottom)];
    })(),
  },

  hangingKneeRaise: {
    view: 'side',
    duration: 3200,
    anchor: { x: 'chest', y: 'chest', at: [100, 70] },
    props: [{ type: 'bar', x: 100, y: 14 }],
    floor: false,
    viewBox: HANG_VIEW,
    ik: [
      { limb: 'armN', target: [100, 14], bend: 1 },
      { limb: 'armF', target: [100, 14], bend: 1 },
    ],
    highlight: ['pelvis'],
    keyframes: (() => {
      const hang: P = { shrug: 3, hipN: 3, hipF: 3, footN: 25, footF: 25 };
      const up: P = { shrug: 3, dy: -3, torso: -10, hipN: 105, kneeN: 105, hipF: 105, kneeF: 105, footN: 40, footF: 40 };
      return [{ at: 0, pose: hang }, ...hold(0.4, 0.55, up)];
    })(),
  },

  lSit: {
    view: 'side',
    duration: 5000,
    anchor: { x: 'chest', y: 'chest', at: [96, 78] },
    props: [{ type: 'parallelBars', x1: 62, x2: 138, y: 130 }],
    ik: [
      { limb: 'armN', target: [98, 130], bend: 1 },
      { limb: 'armF', target: [98, 130], bend: 1 },
    ],
    highlight: ['pelvis'],
    keyframes: (() => {
      const tuck: P = { torso: -3, hipN: 95, kneeN: 125, hipF: 95, kneeF: 125, footN: 10, footF: 10 };
      const l: P = { torso: -6, hipN: 92, kneeN: 0, hipF: 92, kneeF: 0, footN: 110, footF: 110 };
      return [{ at: 0, pose: tuck }, ...hold(0.25, 0.85, l)];
    })(),
  },

  hollowHold: {
    view: 'side',
    duration: 5000,
    anchor: { x: 'pelvis', at: [100] },
    highlight: ['pelvis'],
    keyframes: (() => {
      const tuck: P = { ...supine, torso: 20, neck: 20, hipN: 70, kneeN: 90, hipF: 70, kneeF: 90, footN: 30, footF: 30, shN: 70, shF: 70 };
      const hollow: P = { ...supine, torso: 10, neck: 25, hipN: 12, hipF: 12, footN: 25, footF: 25, shN: 175, shF: 175 };
      return [{ at: 0, pose: tuck }, ...hold(0.3, 0.85, hollow)];
    })(),
  },

  // ------------------------------------------------------------ Upper body and spine mobility
  deadHang: {
    view: 'front',
    duration: 4000,
    anchor: { x: 'pelvis', y: 'chest', at: [100, 70] },
    props: [{ type: 'bar', x: 100, y: 14, w: 130 }],
    floor: false,
    viewBox: HANG_VIEW,
    ik: [
      { limb: 'armN', target: [134, 14], bend: 1 },
      { limb: 'armF', target: [66, 14], bend: -1 },
    ],
    highlight: ['shoulderN', 'shoulderF'],
    keyframes: [
      { at: 0, pose: { shrug: 7, hipN: 2, hipF: -2, footN: 30, footF: -30 } },
      { at: 0.5, pose: { shrug: 7, hipN: 5, hipF: -5, footN: 30, footF: -30 } },
    ],
  },

  shoulderDislocates: {
    view: 'side',
    duration: 4000,
    anchor: { x: 'pelvis', at: [100] },
    stick: true,
    highlight: ['shoulderN'],
    keyframes: [
      { at: 0, pose: { shN: 20, elN: 0, shF: 20, elF: 0 } },
      { at: 0.5, pose: { shN: 335, elN: 0, shF: 335, elF: 0 } },
    ],
  },

  wallSlides: {
    view: 'front',
    duration: 4000,
    anchor: { x: 'pelvis', at: [100] },
    highlight: ['shoulderN', 'shoulderF'],
    keyframes: [
      { at: 0, pose: { shN: 100, elN: 80, shF: -100, elF: -80 } },
      ...hold(0.45, 0.55, { shN: 160, elN: 8, shF: -160, elF: -8 }),
    ],
  },

  cobra: {
    view: 'side',
    duration: 5000,
    anchor: { x: 'pelvis', y: 'pelvis', at: [92, F] },
    ik: [
      { limb: 'armN', target: [136, F], bend: 1 },
      { limb: 'armF', target: [136, F], bend: 1 },
    ],
    highlight: ['chest'],
    keyframes: (() => {
      const flat: P = { rot: 90, neck: -35, footN: 0, footF: 0 };
      return [{ at: 0, pose: flat }, ...hold(0.35, 0.75, { ...flat, torso: -32, neck: -30 })];
    })(),
  },

  downwardDog: {
    view: 'side',
    duration: 3000,
    anchor: { x: 'pelvis', y: 'pelvis', at: [89, F - 64.3] },
    ik: [
      { limb: 'armN', target: [166, F], bend: 1 },
      { limb: 'armF', target: [166, F], bend: 1 },
    ],
    highlight: ['kneeN', 'ankleN'],
    keyframes: [
      { at: 0, pose: { torso: 130, hipN: -34.5, hipF: -34.5, kneeN: 0, kneeF: 28, footF: 45 } },
      { at: 0.5, pose: { torso: 130, hipN: -34.5, hipF: -34.5, kneeN: 28, kneeF: 0, footN: 45 } },
    ],
  },

  kneeToWall: {
    view: 'side',
    duration: 3000,
    anchor: { x: 'ankleN', y: 'ankleN', at: [118, F] },
    props: [{ type: 'wall', x: 152, top: 20 }],
    ik: [
      { limb: 'armN', target: [145, 70], bend: 1 },
      { limb: 'armF', target: [145, 70], bend: 1 },
      { limb: 'legF', target: [55, F - 7], bend: -1 },
    ],
    highlight: ['ankleN', 'kneeN'],
    keyframes: (() => {
      const back: P = { hipF: -25, kneeF: 0, footF: 55 };
      return [{ at: 0, pose: { ...back, hipN: 30, kneeN: 30 } }, ...hold(0.4, 0.55, { ...back, torso: 5, hipN: 50, kneeN: 90 })];
    })(),
  },
} satisfies Record<string, AnimationDef>;

export type AnimationId = keyof typeof animations;

export function getAnimation(id: AnimationId): AnimationDef {
  return animations[id] as AnimationDef;
}

/** Joint positions in drawing coordinates at `phase` (0..1) of an animation's loop. */
export function frameAt(def: AnimationDef, phase: number): Skeleton {
  const pose = poseAt(def.keyframes, phase, def.view);
  const sk = place(solve(pose, def.view), def.anchor, [pose.dx, pose.dy]);
  return def.ik ? applyIK(sk, def.ik) : sk;
}

export function viewBoxOf(def: AnimationDef): [number, number, number, number] {
  return def.viewBox ?? [0, 0, VIEW_W, VIEW_H];
}
