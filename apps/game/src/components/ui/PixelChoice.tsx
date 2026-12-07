import type { KeyboardEvent } from 'react';
import { useId, useRef } from 'react';
import { Glyph } from './Glyph';
import styles from './PixelChoice.module.css';

export interface ChoiceOption<T extends string | number> {
  value: T;
  label: string;
}

export interface PixelChoiceProps<T extends string | number> {
  label: string;
  options: readonly ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * Pick one of a few options (a radio group). Tab enters the group once; arrow keys move and select.
 * The chosen option carries a check mark as well as its colour.
 */
export function PixelChoice<T extends string | number>({ label, options, value, onChange }: PixelChoiceProps<T>) {
  const labelId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = options.findIndex((o) => o.value === value);
    let next = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % options.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + options.length) % options.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = options.length - 1;
    const option = options[next];
    if (!option) return;
    event.preventDefault();
    onChange(option.value);
    refs.current[next]?.focus();
  };

  return (
    <div className={styles.field}>
      <span id={labelId} className={styles.label}>
        {label}
      </span>
      <div role="radiogroup" aria-labelledby={labelId} className={styles.options} onKeyDown={onKeyDown}>
        {options.map((option, i) => {
          const checked = option.value === value;
          return (
            <button
              key={String(option.value)}
              ref={(node) => {
                refs.current[i] = node;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              className={styles.option}
              onClick={() => onChange(option.value)}
            >
              <Glyph name="check" className={styles.mark} />
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
