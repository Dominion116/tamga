import { useEffect, useRef, useState } from 'react';
import type { OverlayProps } from '../app/OverlayStack';
import { Glyph, Modal, PixelButton } from '../components/ui';
import type { GateCall, GateOutcome } from '../sealed/engine';
import type { Seat, SeatView } from '../sealed/friendSeat';
import styles from '../sealed/boards/boards.module.css';

/** The invite code from the link (#table=CODE), read once at boot (App). */
let pendingCode: string | null = null;
export function setInviteCode(code: string): void {
  pendingCode = code.toUpperCase();
}

const CALLS: readonly { call: GateCall; label: string }[] = [
  { call: 'wave', label: 'Let it pass' },
  { call: 'toll', label: 'Ask for a fee' },
  { call: 'inspect', label: 'Check the label' },
];
const OUTCOME_WORDS: Record<GateOutcome, string> = { waved: 'Let through', tolled: 'Fee paid', honest: 'Label true', lied: 'Caught' };

const load = () => import('../sealed/friendSeat');

/**
 * The inspector's seat at a friend's Tidegate (PRD §5.11 Board 2): opened from an invite link.
 * The friend plays as a guest, takes the seat on Sepolia, reads each public slate, and makes the
 * call; an inspection unseals one bit, and nothing else of the crate is ever theirs to see.
 */
export function FriendSeat({ onClose }: OverlayProps) {
  const [code] = useState(pendingCode);
  const [step, setStep] = useState('Reading the invite…');
  const [error, setError] = useState<string | null>(null);
  const [seat, setSeat] = useState<Seat | null>(null);
  const [view, setView] = useState<SeatView | null>(null);
  const [sending, setSending] = useState(false);
  const alive = useRef(true);

  // Take the seat.
  useEffect(() => {
    alive.current = true;
    if (!code) {
      setError('This link has no game code.');
      return;
    }
    void load()
      .then((m) => m.takeSeat(code, (words) => alive.current && setStep(words)))
      .then((s) => alive.current && setSeat(s))
      .catch((e: unknown) => alive.current && setError(e instanceof Error ? e.message : 'You could not join this game.'));
    return () => {
      alive.current = false;
    };
  }, [code]);

  // Follow the table while seated.
  useEffect(() => {
    if (!seat) return;
    let stop = false;
    const tick = async () => {
      try {
        const next = await (await load()).readSeat(seat);
        if (!stop) setView(next);
      } catch {
        // A missed read: the next one will do.
      }
      if (!stop) timer = setTimeout(() => void tick(), 4_000);
    };
    let timer = setTimeout(() => void tick(), 0);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [seat]);

  const run = async (work: (m: Awaited<ReturnType<typeof load>>, s: Seat) => Promise<void>) => {
    if (!seat) return;
    setSending(true);
    setError(null);
    try {
      await work(await load(), seat);
      setView(await (await load()).readSeat(seat));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That move was not accepted.');
    } finally {
      setSending(false);
    }
  };

  const leave = () => {
    if (window.location.hash.startsWith('#table=')) window.history.replaceState(null, '', window.location.pathname);
    onClose();
  };

  const slate = view?.declarations[view.gate];
  return (
    <Modal open onClose={leave} title="The Tidegates: you are the inspector" variant="brass" width={316} height={176}>
      <div className={styles.board}>
        {!seat ? (
          <p className={styles.text}>{error ?? step}</p>
        ) : !view ? (
          <p className={styles.text}>Opening the game…</p>
        ) : (
          <>
            <p className={styles.kicker}>
              {seat.host}is trying to get two hidden machine parts past you. Catch a crate with a false label to win.
            </p>
            <ol className={styles.gates} aria-label="The three gates">
              {[0, 1, 2].map((i) => {
                const outcome = view.outcomes[i];
                const declared = view.declarations[i];
                return (
                  <li key={i} className={styles.gate} data-current={i === view.gate && view.phase !== 'done' ? true : undefined} data-outcome={outcome}>
                    <span className={styles.gateName}>Gate {i + 1}</span>
                    <span className={styles.slate}>{declared ? `${declared.count} ${declared.goods}` : '—'}</span>
                    {outcome && (
                      <span className={styles.gateOutcome}>
                        <Glyph name={outcome === 'lied' ? 'cross' : 'check'} /> {OUTCOME_WORDS[outcome]}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
            {view.phase === 'pack' && <p className={styles.flash}>Your friend is packing a crate for gate {view.gate + 1}…</p>}
            {view.phase === 'inspector' && (
              <>
                <p className={styles.text}>
                  The label says <strong>{slate ? `${slate.count} ${slate.goods}` : 'nothing yet'}</strong>. Do you believe it?
                </p>
                <div className={styles.actions}>
                  {CALLS.map((c) => (
                    <PixelButton key={c.call} variant={c.call === 'inspect' ? 'candle' : 'glass'} size="sm" disabled={sending} onClick={() => void run((m, s) => m.makeCall(s, c.call))}>
                      {c.label}
                    </PixelButton>
                  ))}
                </div>
              </>
            )}
            {view.phase === 'toll' && <p className={styles.flash}>You asked for a fee. Your friend can pay it, or refuse and let you check the crate.</p>}
            {view.phase === 'inspect' && (
              <PixelButton variant="candle" size="sm" disabled={sending} onClick={() => void run((m, s) => m.openCrate(s))}>
                Check: is the label true?
              </PixelButton>
            )}
            {view.phase === 'unsealing' && <p className={styles.flash}>Checking whether the label is true…</p>}
            {view.phase === 'done' && (
              <p className={styles.kicker}>{view.result === 'won' ? 'Your friend got the machine through. They win!' : 'You stopped the machine. You win!'}</p>
            )}
            {sending && <p className={styles.note}>Sending your move…</p>}
            {error && <p className={styles.note}>{error}</p>}
          </>
        )}
        <p className={styles.note}>You can see the labels, and whether a label you checked is true. You can never see inside a crate.</p>
        <div className={styles.actions}>
          <PixelButton variant="glass" size="sm" onClick={leave}>
            {view?.phase === 'done' ? 'Back to the game' : 'Leave the game'}
          </PixelButton>
        </div>
      </div>
    </Modal>
  );
}
