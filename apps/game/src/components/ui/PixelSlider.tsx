import type { CSSProperties } from 'react';
import { useId } from 'react';
import styles from './PixelSlider.module.css';

export interface PixelSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** How the value is shown next to the label and read out, e.g. `(v) => \`${v}%\``. */
  format?: (value: number) => string;
  disabled?: boolean;
}

/**
 * A native range input under a pixel skin, so keyboard, touch and screen readers work for free.
 * The value is always printed beside the label: a glass element shows its content (PRD §5.2).
 */
export function PixelSlider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  format = String,
  disabled = false,
}: PixelSliderProps) {
  const id = useId();
  const shown = format(value);
  const fill = max > min ? ((value - min) / (max - min)) * 100 : 0;
  const style = { '--fill': `${fill}%` } as CSSProperties;

  return (
    <div className={styles.slider} data-disabled={disabled || undefined}>
      <div className={styles.row}>
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className={styles.value}>
          {shown}
        </output>
      </div>
      <div className={styles.track} style={style}>
        <input
          id={id}
          className={styles.range}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          aria-valuetext={shown}
          onChange={(e) => onChange(Number(e.currentTarget.value))}
        />
      </div>
    </div>
  );
}
