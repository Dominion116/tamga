import { useState } from 'react';
import { chapterFor, chapterNumeral } from '@tamga/content';
import type { OverlayProps } from '../app/OverlayStack';
import { ConfirmDialog, Modal, PixelButton, toast } from '../components/ui';
import { closeOverlay, devCollectNext, devLoseNerve, devCompleteCurrentChapter, devCompleteNextObjective, devResetProgress } from '../state/actions';
import { getMockPace, setMockPace } from '../sealed/mock/core';
import { getForceStandIn, setForceStandIn } from '../sealed/engines';
import { smokeTest } from '../fhe';
import type { SealError } from '../fhe';
import { chapterStatus } from '../state/progress';
import { useStore } from '../state/store';
import styles from './DevMenu.module.css';

/**
 * The dev menu (PRD Phase 3): drives progress without gameplay, so unlocking, the cards, the letter
 * seals and Chapter Complete can be exercised. Opened with the ` key or from the gameplay screen.
 */
export function DevMenu({ onClose }: OverlayProps) {
  const progress = useStore((s) => s.progress.current);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pace, setPace] = useState(getMockPace());
  const [standIn, setStandIn] = useState(getForceStandIn());
  const [sealing, setSealing] = useState(false);

  // The Phase 10 smoke test: one live encrypt against the Sepolia relayer (PRD §11.3).
  const seal = () => {
    setSealing(true);
    smokeTest()
      .then((r) => {
        console.info('FHE smoke test', r);
        toast.show({ tone: 'success', title: `Sealed in ${(r.ms / 1000).toFixed(1)} s`, body: `Handle ${r.handle.slice(0, 18)}…, proof ${r.proofBytes} bytes.`, duration: 8000 });
      })
      .catch((error: SealError) => {
        console.error('FHE smoke test failed', error.raw ?? error);
        toast.show({ tone: 'warning', title: error.inWorld, body: error.detail, duration: 0 });
      })
      .finally(() => setSealing(false));
  };
  const chapter = chapterFor(progress?.currentChapter ?? 'prologue');
  const numeral = chapterNumeral(chapter);
  const label = numeral ? `Chapter ${numeral}: ${chapter.title}` : `Prologue: ${chapter.title}`;
  const WORDS = { locked: 'locked', available: 'available', inProgress: 'in progress', completed: 'completed' } as const;
  const status = progress ? WORDS[chapterStatus(progress, chapter.id)] : 'no save yet';

  const complete = () => {
    const refused = devCompleteCurrentChapter();
    if (refused) toast.show({ tone: 'warning', title: 'Not yet', body: refused });
    else closeOverlay('devMenu');
  };
  const objective = () => {
    const done = devCompleteNextObjective();
    toast.show(done ? { tone: 'success', title: 'Objective done', body: done } : { tone: 'info', title: 'Nothing left to do here' });
  };
  const collectible = () => {
    const found = devCollectNext();
    toast.show(found ? { tone: 'success', title: 'Found', body: found } : { tone: 'info', title: 'Nothing left to find here' });
  };

  return (
    <>
      <Modal open onClose={onClose} title="Dev menu" variant="glass" width={200}>
        <div className={styles.body}>
          <p className={styles.current}>
            {label}
            <br />
            <span className={styles.status}>Status: {status}</span>
          </p>
          <PixelButton variant="candle" size="sm" onClick={complete}>
            Complete current chapter
          </PixelButton>
          <PixelButton variant="glass" size="sm" onClick={objective}>
            Complete next objective
          </PixelButton>
          <PixelButton variant="glass" size="sm" onClick={collectible}>
            Find next collectible
          </PixelButton>
          <PixelButton
            variant="glass"
            size="sm"
            onClick={() => {
              const restarted = devLoseNerve();
              toast.show(
                restarted
                  ? { tone: 'warning', title: 'Out of Nerve', body: 'Wren steadies herself at the start of the street.' }
                  : { tone: 'info', title: 'Lost a point of Nerve' },
              );
            }}
          >
            Lose a Nerve
          </PixelButton>
          <PixelButton
            variant="glass"
            size="sm"
            onClick={() => {
              const next = pace === 'brisk' ? 'sepolia' : 'brisk';
              setMockPace(next);
              setPace(next);
            }}
          >
            Sealed tables: {pace === 'brisk' ? 'brisk waits' : 'Sepolia waits'}
          </PixelButton>
          <PixelButton
            variant="glass"
            size="sm"
            onClick={() => {
              setForceStandIn(!standIn);
              setStandIn(!standIn);
            }}
          >
            Next tables: {standIn ? 'practice mode only' : 'Sepolia when possible'}
          </PixelButton>
          <PixelButton variant="glass" size="sm" disabled={sealing} onClick={seal}>
            {sealing ? 'Sealing on Sepolia…' : 'Seal one value on Sepolia'}
          </PixelButton>
          <PixelButton variant="glass" size="sm" onClick={() => setConfirmReset(true)}>
            Reset progress
          </PixelButton>
          <p className={styles.note}>Sealed results added here are marked as mock on the Proof Card.</p>
        </div>
      </Modal>
      <ConfirmDialog
        open={confirmReset}
        tone="danger"
        title="Reset all progress?"
        confirmLabel="Reset"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          devResetProgress();
          toast.show({ tone: 'success', title: 'Progress reset' });
        }}
      >
        Every chapter, seal and Proof Card entry is deleted. Settings stay.
      </ConfirmDialog>
    </>
  );
}
