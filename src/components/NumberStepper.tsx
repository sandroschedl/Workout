import { useEffect, useState } from 'react';

type Props = {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  /** Shown when the value is empty, e.g. the default. */
  placeholder?: string;
  size?: 'normal' | 'big';
};

/** A number field with − and + buttons. Clearing the field gives `undefined`. */
export function NumberStepper({ label, value, onChange, step = 1, min = 0, max = 9999, unit, placeholder, size = 'normal' }: Props) {
  const [text, setText] = useState(value === undefined ? '' : String(value));
  useEffect(() => setText(value === undefined ? '' : String(value)), [value]);

  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n * 100) / 100));
  const bump = (d: number) => onChange(clamp((value ?? (Number(placeholder) || 0)) + d));

  return (
    <div className={`stepper stepper-${size}`}>
      <span className="stepper-label">{label}</span>
      <div className="stepper-row">
        <button type="button" className="stepper-btn" aria-label={`Less ${label}`} onClick={() => bump(-step)}>
          −
        </button>
        <input
          className="stepper-input"
          inputMode="decimal"
          aria-label={label}
          value={text}
          placeholder={placeholder}
          onChange={(e) => {
            const t = e.target.value.replace(',', '.');
            setText(t);
            if (t.trim() === '') onChange(undefined);
            else if (!Number.isNaN(Number(t))) onChange(clamp(Number(t)));
          }}
          onBlur={() => setText(value === undefined ? '' : String(value))}
        />
        <button type="button" className="stepper-btn" aria-label={`More ${label}`} onClick={() => bump(step)}>
          +
        </button>
        {unit && <span className="stepper-unit">{unit}</span>}
      </div>
    </div>
  );
}
