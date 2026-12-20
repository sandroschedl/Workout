import { useEffect, useRef, useState } from 'react';
import { frameAt, getAnimation, viewBoxOf, type AnimationId, type Prop } from './animations';
import { FLOOR_Y, SEG, type Point, type Skeleton } from './kinematics';

type Props = {
  animation: AnimationId;
  /** Freeze the figure at this phase (0..1) instead of animating. */
  phase?: number;
  paused?: boolean;
  /** Flip horizontally, e.g. to show the other side of a one-sided exercise. */
  mirror?: boolean;
  className?: string;
  label?: string;
};

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** Loop phase (0..1) driven by requestAnimationFrame; frozen when `running` is false. */
function useLoopPhase(duration: number, running: boolean): number {
  const [phase, setPhase] = useState(0);
  const phaseRef = useRef(0);
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      phaseRef.current = (phaseRef.current + (now - last) / duration) % 1;
      last = now;
      setPhase(phaseRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [duration, running]);
  return phase;
}

const line = (a: Point, b: Point) => ({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] });

function PropShape({ prop }: { prop: Prop }) {
  switch (prop.type) {
    case 'wall':
      return <rect className="fig-prop" x={prop.x - 6} y={prop.top} width={6} height={FLOOR_Y - prop.top} />;
    case 'box':
      return <rect className="fig-prop" x={prop.x} y={prop.y} width={prop.w} height={prop.h} rx={2} />;
    case 'chair':
      return (
        <g className="fig-prop-line">
          <line x1={prop.x} y1={prop.seatY} x2={prop.x + prop.w} y2={prop.seatY} />
          <line x1={prop.x} y1={prop.seatY} x2={prop.x} y2={prop.seatY - prop.backH} />
          <line x1={prop.x + 2} y1={prop.seatY} x2={prop.x + 2} y2={FLOOR_Y} />
          <line x1={prop.x + prop.w - 2} y1={prop.seatY} x2={prop.x + prop.w - 2} y2={FLOOR_Y} />
        </g>
      );
    case 'bar':
      return prop.w ? (
        <line className="fig-bar" x1={prop.x - prop.w / 2} y1={prop.y} x2={prop.x + prop.w / 2} y2={prop.y} />
      ) : (
        <circle className="fig-bar-end" cx={prop.x} cy={prop.y} r={4} />
      );
    case 'parallelBars':
      return (
        <g className="fig-prop-line">
          <line x1={prop.x1 + 4} y1={prop.y} x2={prop.x1 + 4} y2={FLOOR_Y} />
          <line x1={prop.x2 - 4} y1={prop.y} x2={prop.x2 - 4} y2={FLOOR_Y} />
          <line className="fig-bar" x1={prop.x1} y1={prop.y} x2={prop.x2} y2={prop.y} />
        </g>
      );
  }
}

function Limbs({ sk, side, className }: { sk: Skeleton; side: 'N' | 'F'; className: string }) {
  const j = (name: string) => sk[`${name}${side}` as keyof Skeleton];
  return (
    <g className={className}>
      <polyline points={[j('hip'), j('knee'), j('ankle'), j('toe')].map((p) => p.join(',')).join(' ')} />
      <polyline points={[j('shoulder'), j('elbow'), j('hand')].map((p) => p.join(',')).join(' ')} />
    </g>
  );
}

export function Figure({ animation, phase, paused, mirror, className, label }: Props) {
  const def = getAnimation(animation);
  const reduced = usePrefersReducedMotion();
  const frozen = phase !== undefined || paused || reduced;
  const live = useLoopPhase(def.duration, !frozen);
  // With reduced motion, show the most "worked" keyframe (the second one) as a still.
  const p = phase ?? (reduced ? (def.keyframes[1]?.at ?? 0) : live);

  const sk = frameAt(def, p);
  const front = def.view === 'front';
  const [vx, vy, vw, vh] = viewBoxOf(def);

  return (
    <svg
      className={`figure ${className ?? ''}`}
      viewBox={`${vx} ${vy} ${vw} ${vh}`}
      role="img"
      aria-label={label ?? 'Exercise animation'}
    >
      <g transform={mirror ? `translate(${2 * vx + vw} 0) scale(-1 1)` : undefined}>
        {def.props?.map((prop, i) => <PropShape key={i} prop={prop} />)}
        {def.floor !== false && <line className="fig-floor" x1={vx + 8} y1={FLOOR_Y} x2={vx + vw - 8} y2={FLOOR_Y} />}

        <Limbs sk={sk} side="F" className={front && !def.fadeFar ? 'fig-limb' : 'fig-limb fig-far'} />
        <line className="fig-torso" {...line(sk.pelvis, sk.chest)} />
        {front && (
          <>
            <line className="fig-limb" {...line(sk.hipN, sk.hipF)} />
            <line className="fig-limb" {...line(sk.shoulderN, sk.shoulderF)} />
          </>
        )}
        <circle className="fig-head" cx={sk.head[0]} cy={sk.head[1]} r={SEG.headR} />
        <Limbs sk={sk} side="N" className="fig-limb" />
        {def.stick && <circle className="fig-stick" cx={sk.handN[0]} cy={sk.handN[1]} r={5} />}

        {def.highlight.map((name) => (
          <g key={name}>
            <circle className="fig-pulse" cx={sk[name][0]} cy={sk[name][1]} r={7} />
            <circle className="fig-joint" cx={sk[name][0]} cy={sk[name][1]} r={4.5} />
          </g>
        ))}
      </g>
    </svg>
  );
}
