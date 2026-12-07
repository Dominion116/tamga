import styles from './NightCounter.module.css';

/** The story's clock in the map's corner (PRD §5.5): "Nights to Midwinter: N". */
export function NightCounter({ nights }: { nights: number }) {
  return (
    <p className={styles.counter} role="status">
      {nights > 0 ? (
        <>
          Nights to Midwinter: <span className={styles.n}>{nights}</span>
        </>
      ) : (
        <span className={styles.n}>Midwinter morning</span>
      )}
    </p>
  );
}
