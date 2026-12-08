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
  { call: 'wave', label: 'Wave it on' },
  { call: 'toll', label: 'Ask a toll' },
  { call: 'inspect', label: 'Inspect it' },
];
const OUTCOME_WORDS: Record<GateOutcome, string> = { waved: 'Waved on', tolled: 'Toll paid', honest: 'Honest', lied: 'Lied' };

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
      setError('This link has no table code.');
      return;
    }
    void load()
      .then((m) => m.takeSeat(code, (words) => alive.current && setStep(words)))
      .then((s) => alive.current && setSeat(s))
      .catch((e: unknown) => alive.current && setError(e instanceof Error ? e.message : 'The seat could not be taken.'));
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
      setError(e instanceof Error ? e.message : 'Ledger refused the seal.');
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
    <Modal open onClose={leave} title="The Tidegate · the inspector’s seat" variant="brass" width={316} height={176}>
      <div className={styles.board}>
        {!seat ? (
          <p className={styles.text}>{error ?? step}</p>
        ) : !view ? (
          <p className={styles.text}>Taking your post at the gate…</p>
        ) : (
          <>
            <p className={styles.kicker}>
              {seat.host}’s crates · table {seat.tableId.toString()}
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
            {view.phase === 'pack' && <p className={styles.flash}>The courier is packing the crate for gate {view.gate + 1}…</p>}
            {view.phase === 'inspector' && (
              <>
                <p className={styles.text}>
                  The slate reads <strong>{slate ? `${slate.count} ${slate.goods}` : 'nothing yet'}</strong>. Your call.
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
            {view.phase === 'toll' && <p className={styles.flash}>You asked a toll. The courier pays it, or refuses and lets you ask the crate.</p>}
            {view.phase === 'inspect' && (
              <PixelButton variant="candle" size="sm" disabled={sending} onClick={() => void run((m, s) => m.openCrate(s))}>
                Open the crate: does it match its slate?
              </PixelButton>
            )}
            {view.phase === 'unsealing' && <p className={styles.flash}>The bell rings in the Square: the crate’s one bit is being unsealed…</p>}
            {view.phase === 'done' && (
              <p className={styles.kicker}>{view.result === 'won' ? 'The press got through your gates.' : 'The press did not get through.'}</p>
            )}
            {sending && <p className={styles.note}>Your seal is on its way to Sepolia…</p>}
            {error && <p className={styles.note}>{error}</p>}
          </>
        )}
        <p className={styles.note}>You see the slates and the one bit an inspection unseals. Inside a crate is never yours to see.</p>
        <div className={styles.actions}>
          <PixelButton variant="glass" size="sm" onClick={leave}>
            {view?.phase === 'done' ? 'Back to the game' : 'Leave the seat'}
          </PixelButton>
        </div>
      </div>
    </Modal>
  );
}
