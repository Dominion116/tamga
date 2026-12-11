import { useReducedMotion } from '../../app/motion';
import { patchSettings } from '../../state/actions';
import { Glyph, PixelButton } from '../ui';

/**
 * Stops the snow, the drifting city and everything else that moves by itself, or starts it again.
 * It is the Reduced motion setting, within reach on the screens that never stop moving.
 */
export function MotionButton({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  const label = reduced ? 'Play motion' : 'Pause motion';
  return (
    <PixelButton
      variant="glass"
      size="sm"
      className={className}
      aria-label={label}
      title={label}
      icon={<Glyph name={reduced ? 'play' : 'pause'} />}
      onClick={() => patchSettings('motion', { mode: reduced ? 'full' : 'reduced' })}
    />
  );
}
