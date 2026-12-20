/**
 * A tiny 2D forward-kinematics model for an abstract stick figure.
 *
 * Angle conventions (degrees), in the body frame before `rot` is applied:
 * - Limb angles are absolute and measured from "straight down"; positive
 *   values swing the limb forward (towards +x, the way the figure faces).
 * - `knee` is flexion: the shank points `hip - knee`.
 * - `el` (elbow) bends the forearm: the forearm points `sh + el`.
 * - `foot` is the absolute direction from ankle to toe (90 = flat, forward).
 * - `torso` is the lean from vertical; positive leans forward.
 * - `neck` tilts the head relative to the torso.
 * - `rot` rotates the whole body around the pelvis (SVG clockwise);
 *   -90 lays the figure on its back with the head to the left.
 * - `shrug` lifts the shoulders along the torso (in drawing units).
 * - `dx`/`dy` move the whole figure after it is anchored, so the anchor
 *   point itself can travel (e.g. the body rising in a pull-up).
 *
 * In the `front` view the same angles apply, but the hips and shoulders are
 * spread apart, "N" is the figure's side on the right of the screen and
 * positive angles point to the right.
 */

export type Pose = {
  rot: number;
  dx: number;
  dy: number;
  shrug: number;
  torso: number;
  neck: number;
  hipN: number;
  kneeN: number;
  footN: number;
  hipF: number;
  kneeF: number;
  footF: number;
  shN: number;
  elN: number;
  shF: number;
  elF: number;
};

export type View = 'side' | 'front';

export type JointName =
  | 'pelvis'
  | 'hipN'
  | 'kneeN'
  | 'ankleN'
  | 'toeN'
  | 'hipF'
  | 'kneeF'
  | 'ankleF'
  | 'toeF'
  | 'chest'
  | 'shoulderN'
  | 'elbowN'
  | 'handN'
  | 'shoulderF'
  | 'elbowF'
  | 'handF'
  | 'head';

export type Point = [number, number];
export type Skeleton = Record<JointName, Point>;

export const SEG = {
  torso: 46,
  neck: 6,
  headR: 9,
  thigh: 40,
  shank: 38,
  footSide: 12,
  footFront: 6,
  upperArm: 28,
  forearm: 26,
  hipHalfWidth: 7,
  shoulderHalfWidth: 13,
} as const;

/** Half the limb stroke width: how far a joint sits above the floor when touching it. */
export const LIMB_RADIUS = 3.5;

export const FLOOR_Y = 186;
export const VIEW_W = 200;
export const VIEW_H = 200;

export function basePose(view: View): Pose {
  return view === 'side'
    ? { rot: 0, dx: 0, dy: 0, shrug: 0, torso: 0, neck: 0, hipN: 0, kneeN: 0, footN: 90, hipF: 0, kneeF: 0, footF: 90, shN: 8, elN: 12, shF: -8, elF: 12 }
    : { rot: 0, dx: 0, dy: 0, shrug: 0, torso: 0, neck: 0, hipN: 0, kneeN: 0, footN: 90, hipF: 0, kneeF: 0, footF: -90, shN: 12, elN: 0, shF: -12, elF: 0 };
}

const RAD = Math.PI / 180;

/** Unit vector for an angle measured from straight down, positive towards +x. */
function down(a: number): Point {
  return [Math.sin(a * RAD), Math.cos(a * RAD)];
}

function add(p: Point, d: Point, len: number): Point {
  return [p[0] + d[0] * len, p[1] + d[1] * len];
}

/** Joint positions in the body frame (pelvis at the origin, before rotation). */
export function solve(pose: Pose, view: View): Skeleton {
  const front = view === 'front';
  const hipOff = front ? SEG.hipHalfWidth : 0;
  const shOff = front ? SEG.shoulderHalfWidth : 0;
  const footLen = front ? SEG.footFront : SEG.footSide;

  const pelvis: Point = [0, 0];
  const hipN: Point = [hipOff, 0];
  const hipF: Point = [-hipOff, 0];
  const kneeN = add(hipN, down(pose.hipN), SEG.thigh);
  const ankleN = add(kneeN, down(pose.hipN - pose.kneeN), SEG.shank);
  const toeN = add(ankleN, down(pose.footN), footLen);
  const kneeF = add(hipF, down(pose.hipF), SEG.thigh);
  const ankleF = add(kneeF, down(pose.hipF - pose.kneeF), SEG.shank);
  const toeF = add(ankleF, down(pose.footF), footLen);

  // The torso points "up" = down(torso + 180) mirrored: lean forward moves the chest to +x.
  const up: Point = [Math.sin(pose.torso * RAD), -Math.cos(pose.torso * RAD)];
  const across: Point = [Math.cos(pose.torso * RAD), Math.sin(pose.torso * RAD)];
  const chest = add(pelvis, up, SEG.torso);
  const shoulderMid = add(chest, up, pose.shrug);
  const shoulderN = add(shoulderMid, across, shOff);
  const shoulderF = add(shoulderMid, across, -shOff);
  const elbowN = add(shoulderN, down(pose.shN), SEG.upperArm);
  const handN = add(elbowN, down(pose.shN + pose.elN), SEG.forearm);
  const elbowF = add(shoulderF, down(pose.shF), SEG.upperArm);
  const handF = add(elbowF, down(pose.shF + pose.elF), SEG.forearm);

  const headAngle = (pose.torso + pose.neck) * RAD;
  const head = add(chest, [Math.sin(headAngle), -Math.cos(headAngle)], SEG.neck + SEG.headR);

  const sk: Skeleton = {
    pelvis, hipN, kneeN, ankleN, toeN, hipF, kneeF, ankleF, toeF,
    chest, shoulderN, elbowN, handN, shoulderF, elbowF, handF, head,
  };

  if (pose.rot !== 0) {
    const c = Math.cos(pose.rot * RAD);
    const s = Math.sin(pose.rot * RAD);
    for (const k of Object.keys(sk) as JointName[]) {
      const [x, y] = sk[k];
      sk[k] = [x * c - y * s, x * s + y * c];
    }
  }
  return sk;
}

export type Anchor = {
  /** Joint (or the midpoint between both ankles) pinned horizontally to `at[0]`. */
  x: JointName | 'feetMid';
  /** Joint pinned vertically to `at[1]`. Omit to rest the lowest point on the floor. */
  y?: JointName;
  at: [number, number?];
};

/** Translate a body-frame skeleton into the drawing's coordinates, then shift it by `offset`. */
export function place(sk: Skeleton, anchor: Anchor, offset: Point = [0, 0]): Skeleton {
  const ax = anchor.x === 'feetMid' ? (sk.ankleN[0] + sk.ankleF[0]) / 2 : sk[anchor.x][0];
  const dx = anchor.at[0] - ax + offset[0];

  let dy: number;
  if (anchor.y) {
    dy = (anchor.at[1] ?? 0) - sk[anchor.y][1];
  } else {
    let lowest = sk.head[1] + SEG.headR - LIMB_RADIUS;
    for (const k of Object.keys(sk) as JointName[]) lowest = Math.max(lowest, sk[k][1]);
    dy = FLOOR_Y - LIMB_RADIUS - lowest;
  }
  dy += offset[1];

  const out = {} as Skeleton;
  for (const k of Object.keys(sk) as JointName[]) out[k] = [sk[k][0] + dx, sk[k][1] + dy];
  return out;
}

export type Keyframe = { at: number; pose: Partial<Pose> };

const ease = (u: number) => (1 - Math.cos(Math.PI * u)) / 2;

/**
 * Pose at `phase` (0..1) of a looping sequence of keyframes. Keyframes are
 * sorted by `at`; the last one blends back into the first one.
 */
export function poseAt(keyframes: Keyframe[], phase: number, view: View): Pose {
  const base = basePose(view);
  const full = keyframes.map((k) => ({ at: k.at, pose: { ...base, ...k.pose } }));
  if (full.length === 1) return full[0].pose;

  const p = ((phase % 1) + 1) % 1;
  let i = full.length - 1;
  for (let j = 0; j < full.length; j++) if (full[j].at <= p) i = j;
  const a = full[i];
  const b = full[(i + 1) % full.length];
  let span = b.at - a.at;
  let pos = p - a.at;
  if (span <= 0) span += 1;
  if (pos < 0) pos += 1;
  const u = ease(Math.min(1, pos / span));

  const out = { ...a.pose };
  for (const k of Object.keys(out) as (keyof Pose)[]) out[k] = a.pose[k] + (b.pose[k] - a.pose[k]) * u;
  return out;
}

export type IKLimb = 'armN' | 'armF' | 'legN' | 'legF';

/**
 * Inverse kinematics: bend a limb so its hand or ankle reaches `target`
 * (drawing coordinates). `bend` picks which side the elbow or knee points to.
 * If the target is out of reach the limb stretches straight towards it.
 */
export type IK = { limb: IKLimb; target: Point; bend: 1 | -1 };

const LIMBS: Record<IKLimb, { root: JointName; mid: JointName; end: JointName; tip?: JointName; l1: number; l2: number }> = {
  armN: { root: 'shoulderN', mid: 'elbowN', end: 'handN', l1: SEG.upperArm, l2: SEG.forearm },
  armF: { root: 'shoulderF', mid: 'elbowF', end: 'handF', l1: SEG.upperArm, l2: SEG.forearm },
  legN: { root: 'hipN', mid: 'kneeN', end: 'ankleN', tip: 'toeN', l1: SEG.thigh, l2: SEG.shank },
  legF: { root: 'hipF', mid: 'kneeF', end: 'ankleF', tip: 'toeF', l1: SEG.thigh, l2: SEG.shank },
};

export function applyIK(sk: Skeleton, iks: IK[]): Skeleton {
  const out = { ...sk };
  for (const ik of iks) {
    const { root, mid, end, tip, l1, l2 } = LIMBS[ik.limb];
    const [rx, ry] = out[root];
    const vx = ik.target[0] - rx;
    const vy = ik.target[1] - ry;
    const d = Math.min(Math.max(Math.hypot(vx, vy), Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
    const base = Math.atan2(vy, vx);
    const bendAngle = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
    const a = base + ik.bend * bendAngle;
    const tipOffset: Point | undefined = tip && [out[tip][0] - out[end][0], out[tip][1] - out[end][1]];
    out[mid] = [rx + l1 * Math.cos(a), ry + l1 * Math.sin(a)];
    out[end] = [rx + d * Math.cos(base), ry + d * Math.sin(base)];
    if (tip && tipOffset) out[tip] = [out[end][0] + tipOffset[0], out[end][1] + tipOffset[1]];
  }
  return out;
}
