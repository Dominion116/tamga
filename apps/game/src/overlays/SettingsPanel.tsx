import { useState, useSyncExternalStore } from 'react';
import { BINDINGS } from '../app/controls';
import type { OverlayProps } from '../app/OverlayStack';
import type { ChoiceOption } from '../components/ui';
import {
  ConfirmDialog,
  KeyGlyph,
  Modal,
  PixelButton,
  PixelChoice,
  PixelSlider,
  PixelTabs,
  PixelToggle,
  toast,
} from '../components/ui';
import { closeOverlay, patchSettings, resetAccountChoice, resetSettings } from '../state/actions';
import type { MotionMode, ScaleSetting, TextSize, TextSpeed } from '../state/settings';
import { useStore } from '../state/store';
import styles from './SettingsPanel.module.css';

const SCALES: readonly ChoiceOption<ScaleSetting>[] = [
  { value: 'auto', label: 'Auto' },
  { value: 2, label: '2×' },
  { value: 3, label: '3×' },
  { value: 4, label: '4×' },
  { value: 5, label: '5×' },
  { value: 6, label: '6×' },
];

const TEXT_SIZES: readonly ChoiceOption<TextSize>[] = [
  { value: 1, label: '1×' },
  { value: 1.25, label: '1.25×' },
  { value: 1.5, label: '1.5×' },
];

const TEXT_SPEEDS: readonly ChoiceOption<TextSpeed>[] = [
  { value: 'slow', label: 'Slow' },
  { value: 'normal', label: 'Normal' },
  { value: 'instant', label: 'Instant' },
];

const MOTION: readonly ChoiceOption<MotionMode>[] = [
  { value: 'system', label: 'System' },
  { value: 'reduced', label: 'On' },
  { value: 'full', label: 'Off' },
];

const percent = (v: number) => `${v}%`;

function subscribeFullscreen(listener: () => void) {
  document.addEventListener('fullscreenchange', listener);
  return () => document.removeEventListener('fullscreenchange', listener);
}

/** Fullscreen is the browser's state, not a stored setting: it cannot be restored without a click. */
function useFullscreen(): [boolean, (on: boolean) => void] {
  const active = useSyncExternalStore(subscribeFullscreen, () => document.fullscreenElement !== null);
  const set = (on: boolean) => {
    const request = on ? document.documentElement.requestFullscreen() : document.exitFullscreen();
    request.catch(() => toast.show({ tone: 'warning', title: 'Fullscreen was refused by the browser' }));
  };
  return [active, set];
}

function SoundTab() {
  const audio = useStore((s) => s.settings.audio);
  return (
    <div className={styles.fields}>
      <PixelSlider label="Master" value={audio.master} step={10} format={percent} onChange={(master) => patchSettings('audio', { master })} />
      <PixelSlider label="Music" value={audio.music} step={10} format={percent} onChange={(music) => patchSettings('audio', { music })} />
      <PixelSlider label="Effects" value={audio.effects} step={10} format={percent} onChange={(effects) => patchSettings('audio', { effects })} />
      <p className={styles.note}>Sound arrives with the music loops; these levels are kept until then.</p>
    </div>
  );
}

function DisplayTab() {
  const display = useStore((s) => s.settings.display);
  const motion = useStore((s) => s.settings.motion.mode);
  const underTheHood = useStore((s) => s.settings.advanced.underTheHood);
  const [fullscreen, setFullscreen] = useFullscreen();
  return (
    <div className={styles.fields}>
      <PixelChoice label="Pixel scale" options={SCALES} value={display.scale} onChange={(scale) => patchSettings('display', { scale })} />
      <p className={styles.note}>Auto picks the largest whole scale that fits. A fixed scale is capped to the window.</p>
      {document.fullscreenEnabled && <PixelToggle label="Fullscreen" checked={fullscreen} onChange={setFullscreen} />}
      <PixelToggle label="Screen shake" checked={display.screenShake} onChange={(screenShake) => patchSettings('display', { screenShake })} />
      <PixelChoice label="Reduced motion" options={MOTION} value={motion} onChange={(mode) => patchSettings('motion', { mode })} />
      <PixelToggle
        label="Under the hood"
        checked={underTheHood}
        onChange={(on) => patchSettings('advanced', { underTheHood: on })}
      />
      <p className={styles.note}>Shows small transaction links and contract names on the sealed tables.</p>
    </div>
  );
}

function TextTab() {
  const text = useStore((s) => s.settings.text);
  return (
    <div className={styles.fields}>
      <PixelChoice label="Text size" options={TEXT_SIZES} value={text.size} onChange={(size) => patchSettings('text', { size })} />
      <PixelChoice label="Text speed" options={TEXT_SPEEDS} value={text.speed} onChange={(speed) => patchSettings('text', { speed })} />
      <p className={styles.sample}>“Carry this to the Square, and let no one read it but the bell.”</p>
    </div>
  );
}

function ControlsTab() {
  return (
    <div className={styles.fields}>
      <table className={styles.controls}>
        <thead>
          <tr>
            <th scope="col">Action</th>
            <th scope="col">Keyboard</th>
            <th scope="col">Gamepad</th>
            <th scope="col">Touch</th>
          </tr>
        </thead>
        <tbody>
          {BINDINGS.map((b) => (
            <tr key={b.action}>
              <th scope="row">{b.action}</th>
              <td>
                <span className={styles.keys}>
                  {b.keys.map((k) => (
                    <KeyGlyph key={k} keyName={k} />
                  ))}
                  {b.keyNote && <span className={styles.keyNote}>{b.keyNote}</span>}
                </span>
              </td>
              <td>{b.gamepad}</td>
              <td>{b.touch}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.note}>Rebinding comes later. This chart is read-only.</p>
    </div>
  );
}

function AccountTab() {
  const account = useStore((s) => s.account);
  const status =
    account.mode === 'guest'
      ? `Playing as a guest: ${account.displayName ?? 'Courier'}.`
      : account.mode === 'account'
        ? 'Signed in (a local placeholder: real sign-in is not wired up yet).'
        : 'No choice made yet.';
  return (
    <div className={styles.fields}>
      <p className={styles.status}>{status}</p>
      <p className={styles.note}>
        Upgrading a guest to an account, exporting the guest key, signing out and topping up the purse arrive with
        accounts and wallets.
      </p>
      <div>
        <PixelButton
          variant="parchment"
          size="sm"
          onClick={() => {
            resetAccountChoice();
            closeOverlay('settings');
          }}
        >
          Change how you play
        </PixelButton>
      </div>
    </div>
  );
}

/** Settings (PRD §5.10). Every change applies at once and is saved to this browser. */
export function SettingsPanel({ onClose }: OverlayProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <>
      <Modal
        open
        onClose={onClose}
        title="Settings"
        width={272}
        footer={
          <>
            <PixelButton variant="parchment" size="sm" onClick={() => setConfirmReset(true)}>
              Reset settings
            </PixelButton>
            <PixelButton variant="candle" size="sm" onClick={onClose}>
              Done
            </PixelButton>
          </>
        }
      >
        <PixelTabs
          label="Settings sections"
          tabs={[
            { id: 'sound', label: 'Sound', content: <SoundTab /> },
            { id: 'display', label: 'Display', content: <DisplayTab /> },
            { id: 'text', label: 'Text', content: <TextTab /> },
            { id: 'controls', label: 'Controls', content: <ControlsTab /> },
            { id: 'account', label: 'Account', content: <AccountTab /> },
          ]}
        />
      </Modal>
      <ConfirmDialog
        open={confirmReset}
        tone="danger"
        title="Reset all settings?"
        confirmLabel="Reset"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          resetSettings();
          toast.show({ tone: 'success', title: 'Settings reset' });
        }}
      >
        Sound, display, text and motion go back to their defaults. Your saves are not touched.
      </ConfirmDialog>
    </>
  );
}
