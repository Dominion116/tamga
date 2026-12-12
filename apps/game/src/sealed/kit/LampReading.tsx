import { useState } from 'react';
import { Glyph, PixelButton } from '../../components/ui';
import { setOil } from '../../state/actions';
import { useStore } from '../../state/store';
import styles from './kit.module.css';

interface LampReadingProps {
  /** The button's words ("Look at his card", "Count your coins"). */
  what: string;
  /** Lamp oil it costs, if the rules say so. */
  cost?: number;
  disabled?: boolean;
  /** Asks the engine (user decryption) and returns what the player sees. */
  read: () => Promise<string>;
  /** A reading belongs to a moment: when this changes, the old reading fades. */
  moment?: string | number;
}

/**
 * Reading by your own lamp (PRD §5.11): a private decryption. It spends Lamp oil when the rules
 * say so, and shows the value inside the lamp's glow, to this player only.
 */
export function LampReading({ what, cost = 0, disabled = false, read, moment }: LampReadingProps) {
  const oil = useStore((s) => s.player.oil);
  const [reading, setReading] = useState<{ moment: string | number | undefined; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const short = oil < cost;
  const current = reading && reading.moment === moment ? reading.text : null;

  const onRead = async () => {
    setBusy(true);
    try {
      if (cost > 0) setOil(oil - cost);
      setReading({ moment, text: await read() });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.lamp}>
      <PixelButton variant="glass" size="sm" disabled={disabled || busy || short} onClick={() => void onRead()}>
        <Glyph name="lamp" /> {what} (only you see it){cost > 0 ? ` · ${cost} lamp oil` : ''}
      </PixelButton>
      {busy && <span className={styles.lampGlow}>Looking…</span>}
      {!busy && current && (
        <span className={styles.lampGlow} role="status">
          {current}
        </span>
      )}
      {!busy && !current && short && <span className={styles.note}>Not enough lamp oil. It fills up while you walk, or when you rest on a bench.</span>}
    </div>
  );
}
