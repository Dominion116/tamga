import type { Objective } from '@tamga/content';
import { requiredObjectives } from '@tamga/content';
import type { InputDevice, Zone } from '../../phaser/bridge';
import { nextStep } from '../../state/guide';
import { MAX_NERVE, MAX_OIL } from '../../state/player';
import type { PlayerState } from '../../state/player';
import type { Progress } from '../../state/progress';
import { Glyph } from '../ui';
import type { ControlAction } from './ControlGlyph';
import { ControlGlyph } from './ControlGlyph';
import styles from './GameHUD.module.css';

interface GameHUDProps {
  progress: Progress;
  player: PlayerState;
  device: InputDevice;
  /** The zone Wren is in, for the interact prompt. */
  zone: Zone | null;
  onShortcut: (action: Exclude<ControlAction, 'interact'>) => void;
}

/** The goal to show: the chapter's first required objective not done. */
function currentObjective(progress: Progress): Objective | null {
  return requiredObjectives(progress.currentChapter).find((o) => !progress.completedObjectives.includes(o.id)) ?? null;
}

/**
 * The HUD (PRD §5.6), a DOM layer over the viewport that stays out of its middle 60%: Nerve and
 * Lamp oil top left, the objective top right, shortcuts bottom right, the interact prompt at the
 * bottom. Toasts are the app's own, top-centre.
 */
export function GameHUD({ progress, player, device, zone, onShortcut }: GameHUDProps) {
  const objective = currentObjective(progress);
  const next = nextStep(progress);
  const oilShare = player.oil / MAX_OIL;
  /** The next step is somewhere else: the way there is the map, so the Map button is pointed out. */
  const viaMap = !!next && next.location !== progress.currentLocation;

  return (
    <div className={styles.hud} data-device={device}>
      <div className={styles.vitals}>
        <div className={styles.nerve} role="img" aria-label={`Lives: ${player.nerve} of ${MAX_NERVE}`}>
          {Array.from({ length: MAX_NERVE }, (_, i) => (
            <span key={i} className={styles.pip} data-full={i < player.nerve || undefined}>
              <Glyph name={i < player.nerve ? 'pip' : 'pipEmpty'} />
            </span>
          ))}
        </div>
        <div
          className={styles.oil}
          role="meter"
          aria-label="Lamp oil"
          aria-valuemin={0}
          aria-valuemax={MAX_OIL}
          aria-valuenow={Math.round(player.oil)}
          data-low={oilShare < 0.25 || undefined}
        >
          <Glyph name="lamp" />
          <span className={styles.bar}>
            <span className={styles.fill} style={{ width: `calc(${Math.round(oilShare * 36)} * var(--px))` }} />
          </span>
        </div>
      </div>

      <section className={styles.tracker} aria-label="Goal" aria-live="polite">
        <p className={styles.objective}>
          <Glyph name={objective || next ? 'drop' : 'check'} /> {objective?.title ?? (next ? 'Finish the chapter' : 'Chapter finished')}
        </p>
        {next && <p className={styles.hint}>Next: {next.text}{viaMap ? ' Open the map to travel there.' : ''}</p>}
      </section>

      {zone && (
        <p className={styles.prompt} role="status">
          <ControlGlyph action="interact" device={device} /> {zone.verb}
          <span className={styles.promptName}> · {zone.name}</span>
        </p>
      )}

      <nav className={styles.shortcuts} aria-label="Shortcuts">
        {(
          [
            ['inventory', 'Bag'],
            ['codex', 'Notes'],
            ['map', 'Map'],
            ['pause', 'Pause'],
          ] as const
        ).map(([action, label]) => (
          <button
            key={action}
            type="button"
            className={styles.shortcut}
            data-point={(action === 'map' && viaMap) || undefined}
            onClick={() => onShortcut(action)}
          >
            <ControlGlyph action={action} device={device} />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
