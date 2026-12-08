import { useState } from 'react';
import { chapterFor, chapterNumeral, locationFor } from '@tamga/content';
import type { OverlayProps } from '../app/OverlayStack';
import { ConfirmDialog, Modal, PixelButton, toast } from '../components/ui';
import { closeOverlay, goTo, loadSlot, openOverlay, saveToSlot, unsavedSince } from '../state/actions';
import { getWrenX } from '../state/position';
import type { SlotNumber, SlotSave } from '../state/saves';
import { readSlot, SLOTS } from '../state/saves';
import styles from './PauseMenu.module.css';

type View = 'menu' | 'save' | 'load';

/** "Chapter I · Market Row", for a slot's line. */
function describe(save: SlotSave): string {
  const chapter = chapterFor(save.progress.currentChapter);
  const numeral = chapterNumeral(chapter);
  const place = locationFor(save.progress.currentLocation)?.name ?? chapter.title;
  return `${numeral ? `Chapter ${numeral}` : 'Prologue'} · ${place}`;
}

function when(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function minutesAgo(iso: string): string {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (!Number.isFinite(minutes) || minutes < 1) return 'less than a minute ago';
  if (minutes < 60) return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  return hours === 1 ? 'an hour ago' : `${hours} hours ago`;
}

/**
 * The pause menu (PRD §5.9): Resume, Inventory, World Map, Codex, Settings, Save Game and Main
 * Menu, plus Load Game for the three manual slots. Leaving with unsaved progress asks first.
 * Gameplay is frozen while it is open (any overlay freezes it).
 */
export function PauseMenu({ onClose }: OverlayProps) {
  const [view, setView] = useState<View>('menu');
  const [slots, setSlots] = useState(() => SLOTS.map((n) => ({ n, save: readSlot(n) })));
  const [leaving, setLeaving] = useState<ReturnType<typeof unsavedSince> | null>(null);
  const [loading, setLoading] = useState<SlotNumber | null>(null);

  const refresh = () => setSlots(SLOTS.map((n) => ({ n, save: readSlot(n) })));

  const save = (n: SlotNumber) => {
    if (saveToSlot(n, getWrenX())) {
      refresh();
      toast.show({ tone: 'success', title: `Saved to slot ${n}`, duration: 3000 });
    } else {
      toast.show({ tone: 'warning', title: 'Nothing to save yet', duration: 3000 });
    }
  };

  const load = (n: SlotNumber) => {
    if (!loadSlot(n)) {
      toast.show({ tone: 'warning', title: `Slot ${n} could not be read`, duration: 3000 });
      return;
    }
    toast.show({ tone: 'success', title: `Loaded slot ${n}`, duration: 3000 });
    closeOverlay('pause');
  };

  const askLoad = (n: SlotNumber) => {
    if (unsavedSince().unsaved) setLoading(n);
    else load(n);
  };

  const leave = () => {
    closeOverlay('pause');
    goTo('menu');
  };

  const askLeave = () => {
    const status = unsavedSince();
    if (status.unsaved) setLeaving(status);
    else leave();
  };

  const saveAndLeave = () => {
    const slot = leaving?.slot ?? 1;
    if (saveToSlot(slot, getWrenX())) toast.show({ tone: 'success', title: `Saved to slot ${slot}`, duration: 3000 });
    setLeaving(null);
    leave();
  };

  const title = view === 'menu' ? 'Paused' : view === 'save' ? 'Save game' : 'Load game';

  return (
    <>
      <Modal
        open={leaving === null && loading === null}
        onClose={view === 'menu' ? onClose : () => setView('menu')}
        title={title}
        variant="parchment"
        width={180}
      >
        {view === 'menu' ? (
          <div className={styles.menu}>
            <PixelButton variant="candle" size="sm" onClick={onClose}>
              Resume
            </PixelButton>
            <PixelButton variant="parchment" size="sm" disabled title="Arrives in Phase 6">
              Inventory
            </PixelButton>
            <PixelButton
              variant="parchment"
              size="sm"
              onClick={() => {
                closeOverlay('pause');
                goTo('worldMap');
              }}
            >
              World Map
            </PixelButton>
            <PixelButton variant="parchment" size="sm" disabled title="Arrives in Phase 6">
              Codex
            </PixelButton>
            <PixelButton variant="parchment" size="sm" onClick={() => openOverlay('settings')}>
              Settings
            </PixelButton>
            <PixelButton variant="parchment" size="sm" onClick={() => setView('save')}>
              Save Game
            </PixelButton>
            <PixelButton variant="parchment" size="sm" onClick={() => setView('load')}>
              Load Game
            </PixelButton>
            <PixelButton variant="parchment" size="sm" onClick={askLeave}>
              Main Menu
            </PixelButton>
            <p className={styles.note}>Inventory and the Codex open in Phase 6.</p>
          </div>
        ) : (
          <div className={styles.slots}>
            <ul className={styles.list}>
              {slots.map(({ n, save: s }) => (
                <li key={n} className={styles.slot}>
                  <span className={styles.slotText}>
                    <span className={styles.slotName}>Slot {n}</span>
                    {s ? (
                      <>
                        <span>{describe(s)}</span>
                        <span className={styles.slotWhen}>{when(s.savedAt)}</span>
                      </>
                    ) : (
                      <span className={styles.slotWhen}>Empty</span>
                    )}
                  </span>
                  {view === 'save' ? (
                    <PixelButton variant="candle" size="sm" onClick={() => save(n)}>
                      {s ? 'Overwrite' : 'Save'}
                    </PixelButton>
                  ) : (
                    <PixelButton variant="candle" size="sm" disabled={!s} onClick={() => askLoad(n)}>
                      Load
                    </PixelButton>
                  )}
                </li>
              ))}
            </ul>
            <PixelButton variant="parchment" size="sm" onClick={() => setView('menu')}>
              Back
            </PixelButton>
          </div>
        )}
      </Modal>

      <Modal
        open={leaving !== null}
        onClose={() => setLeaving(null)}
        title="Leave without saving?"
        width={200}
        footer={
          <>
            <PixelButton variant="candle" size="sm" onClick={saveAndLeave}>
              Save and leave
            </PixelButton>
            <PixelButton variant="parchment" size="sm" onClick={leave}>
              Leave
            </PixelButton>
            <PixelButton variant="parchment" size="sm" onClick={() => setLeaving(null)}>
              Cancel
            </PixelButton>
          </>
        }
      >
        <p className={styles.text}>
          {leaving?.savedAt ? `Your last save was ${minutesAgo(leaving.savedAt)}.` : 'You have not saved this game yet.'}
          {' '}Save and leave uses {leaving?.slot ? `slot ${leaving.slot}` : 'slot 1'}.
        </p>
      </Modal>

      <ConfirmDialog
        open={loading !== null}
        title={`Load slot ${loading ?? ''}?`}
        confirmLabel="Load"
        tone="danger"
        onCancel={() => setLoading(null)}
        onConfirm={() => {
          const n = loading;
          setLoading(null);
          if (n) load(n);
        }}
      >
        Anything since your last save is lost.
      </ConfirmDialog>
    </>
  );
}
