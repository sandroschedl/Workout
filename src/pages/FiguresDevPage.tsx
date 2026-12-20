import { animations, type AnimationId } from '../figure/animations';
import { Figure } from '../figure/Figure';

const phases = [0, 0.15, 0.3, 0.45, 0.6, 0.8];

/** Developer page (#/dev/figures): every animation frozen at several phases, for tuning poses. */
export function FiguresDevPage() {
  return (
    <>
      <h1>Figure animations</h1>
      {(Object.keys(animations) as AnimationId[]).map((id) => (
        <section key={id} className="dev-row">
          <h2 className="small">{id}</h2>
          <div className="dev-strip">
            <Figure animation={id} className="figure-dev" label={`${id} live`} />
            {phases.map((p) => (
              <Figure key={p} animation={id} phase={p} className="figure-dev" label={`${id} at ${p}`} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
