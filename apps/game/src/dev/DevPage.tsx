import type { ReactNode } from 'react';
import { useState } from 'react';
import { CHAPTERS } from '@tamga/content';
import { BASE_HEIGHT, BASE_WIDTH } from '@tamga/shared';
import { ChapterCard } from '../components/chapters/ChapterCard';
import { LetterSealStrip } from '../components/chapters/LetterSealStrip';
import { WaxSeal } from '../components/chapters/WaxSeal';
import type { ChapterStatus } from '../state/progress';
import { useIntegerScale } from '../app/scale';
import { patchSettings } from '../state/actions';
import type { TextSize } from '../state/settings';
import { TEXT_SIZES } from '../state/settings';
import { useStore } from '../state/store';
import type { ButtonDemoState, ButtonVariant, GlyphName, PanelVariant, ToastTone } from '../components/ui';
import {
  ConfirmDialog,
  Glyph,
  KeyGlyph,
  Modal,
  NotificationToast,
  PixelButton,
  PixelChoice,
  PixelPanel,
  PixelSlider,
  PixelTabs,
  PixelToggle,
  toast,
  Tooltip,
} from '../components/ui';
import styles from './DevPage.module.css';

const SCALES = [2, 3, 4, 5, 6] as const;

const PALETTE: Record<string, readonly string[]> = {
  Glass: ['950', '900', '800', '700', '600', '500', '400', '300', '200', '100'].map((n) => `--glass-${n}`),
  Candle: ['900', '800', '700', '600', '500', '400', '300', '200', '100', '50'].map((n) => `--candle-${n}`),
  Ink: ['950', '900', '800', '700', '500', '300', '200', '100'].map((n) => `--ink-${n}`),
};

const STATES: readonly { token: string; glyph: GlyphName; label: string }[] = [
  { token: '--state-locked', glyph: 'lock', label: 'Locked' },
  { token: '--state-available', glyph: 'right', label: 'Available' },
  { token: '--state-progress', glyph: 'info', label: 'In progress' },
  { token: '--state-completed', glyph: 'check', label: 'Completed' },
  { token: '--state-danger', glyph: 'bang', label: 'Danger' },
  { token: '--state-verified', glyph: 'check', label: 'Verified' },
];

const BUTTON_VARIANTS: readonly ButtonVariant[] = ['candle', 'glass', 'parchment'];
const BUTTON_STATES: readonly { label: string; demo?: ButtonDemoState; disabled?: boolean }[] = [
  { label: 'Idle' },
  { label: 'Hover', demo: 'hover' },
  { label: 'Pressed', demo: 'pressed' },
  { label: 'Focus', demo: 'focus' },
  { label: 'Disabled', disabled: true },
];

const PANELS: readonly { variant: PanelVariant; title: string; text: string }[] = [
  { variant: 'glass', title: 'Glass', text: 'Cold light. Whatever sits in here, everyone can see.' },
  { variant: 'parchment', title: 'Parchment', text: 'Warm paper, for dialogue, letters and the inventory.' },
  { variant: 'brass', title: 'Brass', text: 'The sealed-game tables. Wax and tamga live on brass.' },
];

const TOASTS: readonly { tone: ToastTone; title: string; body: string }[] = [
  { tone: 'info', title: 'The wax is cooling…', body: 'Your seal is being set.' },
  { tone: 'success', title: 'Progress saved', body: 'Chapter I, the Lamp Market.' },
  { tone: 'warning', title: 'Your purse is empty', body: 'Top up to keep sealing.' },
  { tone: 'danger', title: 'The Well is busy', body: 'Try again in a moment.' },
];

const GLYPHS: readonly GlyphName[] = ['lock', 'check', 'cross', 'bang', 'info', 'up', 'down', 'left', 'right'];

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.h2}>{title}</h2>
      {note && <p className={styles.note}>{note}</p>}
      {children}
    </section>
  );
}

/**
 * The design-system page at #dev (PRD Phase 1): every primitive in every state, at a chosen integer
 * scale, so crispness and focus can be checked on the Vercel preview.
 */
export default function DevPage() {
  const [fixedScale, setFixedScale] = useState<number | undefined>(undefined);
  // A preview scale may exceed the window here: the page scrolls.
  const scale = useIntegerScale(fixedScale, true);
  const textScale = useStore((s) => s.settings.text.size);
  const setTextScale = (size: TextSize) => patchSettings('text', { size });
  const [choice, setChoice] = useState<'slow' | 'normal' | 'instant'>('normal');
  const [crackKey, setCrackKey] = useState(0);

  const [volume, setVolume] = useState(70);
  const [speed, setSpeed] = useState(2);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [dangerOpen, setDangerOpen] = useState(false);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.h1}>Tamga design system</h1>
          <p className={styles.note}>
            Art scale {scale}× ({BASE_WIDTH * scale}×{BASE_HEIGHT * scale}). Tab through the page to check focus.
          </p>
        </div>
        <div className={styles.controls}>
          <div className={styles.group} role="group" aria-label="Art scale">
            <span className={styles.groupLabel}>Scale</span>
            <PixelButton
              size="sm"
              variant="glass"
              aria-pressed={fixedScale === undefined}
              onClick={() => setFixedScale(undefined)}
            >
              Auto
            </PixelButton>
            {SCALES.map((s) => (
              <PixelButton
                key={s}
                size="sm"
                variant={fixedScale === s ? 'candle' : 'glass'}
                aria-pressed={fixedScale === s}
                onClick={() => setFixedScale(s)}
              >
                {`${s}×`}
              </PixelButton>
            ))}
          </div>
          <div className={styles.group} role="group" aria-label="Text size">
            <span className={styles.groupLabel}>Text</span>
            {TEXT_SIZES.map((t) => (
              <PixelButton
                key={t}
                size="sm"
                variant={textScale === t ? 'candle' : 'glass'}
                aria-pressed={textScale === t}
                onClick={() => setTextScale(t)}
              >
                {`${t}×`}
              </PixelButton>
            ))}
          </div>
          <PixelButton size="sm" variant="parchment" onClick={() => (window.location.hash = '')}>
            Back
          </PixelButton>
        </div>
      </header>

      <Section title="Type">
        <p className={styles.display}>Pixelify Sans: the Glass City</p>
        <p className={styles.label}>Silkscreen: labels, buttons and HUD</p>
        <p>
          Pixelify Sans regular carries dialogue and long text. It follows the text-size setting, so this line grows at 1.25×
          and 1.5× while labels stay put.
        </p>
      </Section>

      <Section title="Palette" note="Values are provisional until the recoloured asset packs land.">
        {Object.entries(PALETTE).map(([group, tokens]) => (
          <div key={group} className={styles.swatchRow}>
            <span className={styles.groupLabel}>{group}</span>
            {tokens.map((token) => (
              <span key={token} className={styles.swatch} style={{ background: `var(${token})` }} title={token}>
                <span className="visually-hidden">{token}</span>
              </span>
            ))}
          </div>
        ))}
        <div className={styles.states}>
          {STATES.map((s) => (
            <span key={s.token} className={styles.state} style={{ background: `var(${s.token})` }}>
              <Glyph name={s.glyph} />
              {s.label}
            </span>
          ))}
        </div>
      </Section>

      <Section title="PixelButton" note="Idle, hover, pressed, focus and disabled (focusable, with a lock).">
        <div className={styles.buttonGrid}>
          <span />
          {BUTTON_STATES.map((s) => (
            <span key={s.label} className={styles.groupLabel}>
              {s.label}
            </span>
          ))}
          {BUTTON_VARIANTS.map((variant) => (
            <ButtonRow key={variant} variant={variant} />
          ))}
        </div>
      </Section>

      <Section title="PixelPanel">
        <div className={styles.panels}>
          {PANELS.map((p) => (
            <PixelPanel key={p.variant} variant={p.variant} title={p.title}>
              {p.text}
            </PixelPanel>
          ))}
        </div>
      </Section>

      <Section title="PixelChoice" note="A radio group: arrow keys move and select. The check mark shows the choice.">
        <PixelPanel variant="parchment" className={styles.settings}>
          <PixelChoice
            label="Text speed"
            options={[
              { value: 'slow', label: 'Slow' },
              { value: 'normal', label: 'Normal' },
              { value: 'instant', label: 'Instant' },
            ]}
            value={choice}
            onChange={setChoice}
          />
        </PixelPanel>
      </Section>

      <Section title="PixelSlider and PixelToggle">
        <PixelPanel variant="glass" className={styles.settings}>
          <PixelSlider label="Music" value={volume} onChange={setVolume} format={(v) => `${v}%`} />
          <PixelSlider
            label="Text speed"
            value={speed}
            min={1}
            max={3}
            onChange={setSpeed}
            format={(v) => ['Slow', 'Normal', 'Fast'][v - 1] ?? String(v)}
          />
          <PixelSlider label="Disabled" value={40} onChange={() => undefined} disabled />
          <PixelToggle label="Reduced motion" checked={reducedMotion} onChange={setReducedMotion} />
          <PixelToggle label="Captions" checked={captions} onChange={setCaptions} />
          <PixelToggle label="Disabled" checked={false} onChange={() => undefined} disabled />
        </PixelPanel>
      </Section>

      <Section title="PixelTabs" note="Arrow keys, Home and End move between tabs.">
        <PixelTabs
          label="Inventory"
          tabs={[
            { id: 'items', label: 'Items', content: 'A lamp, two candles and a brass key with no door.' },
            { id: 'letters', label: 'Letters', content: 'Tamsin’s letter of passage. One seal of five is cracked.' },
            { id: 'wax', label: 'Wax', content: 'Twelve sticks of oxblood wax.' },
          ]}
        />
      </Section>

      <Section title="Modal and ConfirmDialog" note="Focus moves in, Tab stays inside, Escape closes.">
        <div className={styles.row}>
          <PixelButton variant="glass" onClick={() => setModalOpen(true)}>
            Open modal
          </PixelButton>
          <PixelButton variant="glass" onClick={() => setConfirmOpen(true)}>
            Confirm
          </PixelButton>
          <PixelButton variant="glass" onClick={() => setDangerOpen(true)}>
            Confirm (danger)
          </PixelButton>
        </div>
      </Section>

      <Section title="NotificationToast" note="Each tone has its own glyph as well as its colour.">
        <div className={styles.toastGrid}>
          {TOASTS.map((t, i) => (
            <NotificationToast key={t.tone} toast={{ id: -1 - i, ...t }} />
          ))}
        </div>
        <div className={styles.row}>
          {TOASTS.map((t) => (
            <PixelButton key={t.tone} size="sm" variant="glass" onClick={() => toast.show(t)}>
              {t.tone}
            </PixelButton>
          ))}
        </div>
      </Section>

      <Section title="Tooltip" note="Shows on hover and focus. Never used on sealed elements.">
        <div className={styles.row}>
          <Tooltip content="Opens the codex at the Moon Well.">
            <PixelButton variant="glass">Hover or focus me</PixelButton>
          </Tooltip>
          <Tooltip content="Finish Chapter I to unlock." placement="bottom">
            <PixelButton disabled>Chapter II</PixelButton>
          </Tooltip>
        </div>
      </Section>

      <Section title="KeyGlyph and glyphs">
        <div className={styles.row}>
          <span className={styles.prompt}>
            <KeyGlyph keyName="e" /> Inspect
          </span>
          <span className={styles.prompt}>
            <KeyGlyph keyName="Escape" /> Pause
          </span>
          <span className={styles.prompt}>
            <KeyGlyph keyName="ArrowLeft" />
            <KeyGlyph keyName="ArrowUp" />
            <KeyGlyph keyName="ArrowDown" />
            <KeyGlyph keyName="ArrowRight" /> Walk
          </span>
          <span className={styles.prompt}>
            <KeyGlyph keyName=" " /> Talk
          </span>
        </div>
        <div className={styles.row}>
          {GLYPHS.map((g) => (
            <span key={g} className={styles.glyph}>
              <Glyph name={g} />
              <span className={styles.groupLabel}>{g}</span>
            </span>
          ))}
        </div>
      </Section>

      <Section title="ChapterCard" note="All four states. Locked art is seen through frosted glass (a dither, never a blur).">
        <div className={styles.row}>
          {(['locked', 'available', 'inProgress', 'completed'] as const satisfies readonly ChapterStatus[]).map((status, i) => {
            const chapter = CHAPTERS[i + 2] ?? CHAPTERS[1];
            return chapter ? (
              <ChapterCard
                key={status}
                chapter={chapter}
                status={status}
                progress={{ done: 2, total: 4 }}
                sealGranted={status === 'completed'}
                previous={CHAPTERS[i + 1]}
                onPlay={() => toast.show({ title: `${status}: ${chapter.title}` })}
              />
            ) : null;
          })}
        </div>
      </Section>

      <Section title="WaxSeal and LetterSealStrip" note="Blank, pressed and cracking (the Chapter Complete letter beat).">
        <div className={styles.row}>
          <WaxSeal state="blank" label="Seal I" />
          <WaxSeal state="pressed" label="Seal II" />
          <WaxSeal key={crackKey} state="cracking" label="Seal III" />
          <PixelButton size="sm" variant="glass" onClick={() => setCrackKey((k) => k + 1)}>
            Crack again
          </PixelButton>
        </div>
        <PixelPanel variant="parchment" className={styles.settings}>
          <LetterSealStrip opened={[1, 2]} numerals />
        </PixelPanel>
      </Section>

      <Section title="Canvas" note={`The 320×180 logical canvas at ${scale}×, with a dialogue panel inside.`}>
        <div className={styles.canvas} style={{ width: BASE_WIDTH * scale, height: BASE_HEIGHT * scale }}>
          <PixelPanel variant="parchment" title="Tamsin" className={styles.dialogue}>
            Carry this to the Square, and let no one read it but the bell.
          </PixelPanel>
        </div>
      </Section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="The Moon Well"
        footer={
          <PixelButton variant="candle" onClick={() => setModalOpen(false)}>
            Close
          </PixelButton>
        }
      >
        <p className={styles.modalText}>
          Whatever you drop into the Well stays sealed. Only your own lamp can read it back.
        </p>
        <PixelSlider label="Music" value={volume} onChange={setVolume} format={(v) => `${v}%`} />
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        title="Seal this letter?"
        confirmLabel="Seal it"
        onConfirm={() => {
          setConfirmOpen(false);
          toast.show({ tone: 'success', title: 'Sealed' });
        }}
        onCancel={() => setConfirmOpen(false)}
      >
        Once sealed, no one in the city can read it until the bell rings.
      </ConfirmDialog>

      <ConfirmDialog
        open={dangerOpen}
        tone="danger"
        title="Start the chapter over?"
        confirmLabel="Start over"
        onConfirm={() => {
          setDangerOpen(false);
          toast.show({ tone: 'warning', title: 'Chapter restarted' });
        }}
        onCancel={() => setDangerOpen(false)}
      >
        Your progress in this chapter will be lost. Seals already set in the Square stay set.
      </ConfirmDialog>
    </main>
  );
}

function ButtonRow({ variant }: { variant: ButtonVariant }) {
  return (
    <>
      <span className={styles.groupLabel}>{variant}</span>
      {BUTTON_STATES.map((s) => (
        <span key={s.label}>
          <PixelButton variant={variant} demoState={s.demo} disabled={s.disabled}>
            Begin
          </PixelButton>
        </span>
      ))}
    </>
  );
}
