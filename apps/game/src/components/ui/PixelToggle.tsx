import styles from './PixelToggle.module.css';

export interface PixelToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** An on/off switch. The state is written as ON or OFF beside the knob, never shown by colour alone. */
export function PixelToggle({ label, checked, onChange, disabled = false }: PixelToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      className={styles.toggle}
      onClick={() => onChange(!checked)}
    >
      <span className={styles.label}>{label}</span>
      <span className={styles.control} aria-hidden="true">
        <span className={styles.groove} data-on={checked || undefined}>
          <span className={styles.knob} />
        </span>
        <span className={styles.state}>{checked ? 'On' : 'Off'}</span>
      </span>
    </button>
  );
}
