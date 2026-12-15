import type { GameRules } from '../rules';
import styles from './kit.module.css';

/** A game's rules in plain words: how to win, how to play, and what stays hidden. */
export function RulesCard({ rules }: { rules: GameRules }) {
  return (
    <div className={styles.rules}>
      <p>
        <strong>How to win:</strong> {rules.goal}
      </p>
      <ol className={styles.rulesSteps}>
        {rules.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p>
        <strong>What stays hidden:</strong> {rules.hidden}
      </p>
      <p>
        <strong>What is random:</strong> {rules.random}
      </p>
      <p>
        <strong>How long it takes:</strong> {rules.time}
      </p>
    </div>
  );
}
