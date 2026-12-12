import type { DialogueNode, GameId, NpcId, Scene, SceneId } from '@tamga/content';
import { LOCATIONS, NPC_IDLE, objectiveFor, sceneFor } from '@tamga/content';
import { toast } from '../components/ui/toast';
import { toPhaser } from '../phaser/bridge';
import { closeOverlay, finishChapter, openOverlay, patchSettings } from './actions';
import type { Progress, SealedResult } from './progress';
import * as rules from './progress';
import type { DialogueState, LogLine } from './store';
import { getState, setState } from './store';
import type { Applied, WorldEffect } from './story';
import { applyEffects, choiceOpen, endsScene, enterScene, talkScene } from './story';

/*
 * The dialogue runner (PRD §5.7): it walks a scene's graph one node at a time, applies each
 * node's and choice's effects as they are reached, and does the world effects (another scene, a
 * sealed game, the chapter's end) once the scene is over. The rules it follows are in story.ts.
 */

const MAX_LOG = 80;

/** The node on screen: a scene's, or the idle line dressed as one. */
export function nodeOf(dialogue: DialogueState): DialogueNode | undefined {
  if (dialogue.idle) return { speaker: dialogue.idle.npc, text: dialogue.idle.text };
  return dialogue.scene ? sceneFor(dialogue.scene)?.nodes[dialogue.node] : undefined;
}

function progressNow(): Progress {
  return getState().progress.current ?? rules.newProgress();
}

/** The history (H) holds the scene so far: a new conversation starts it afresh. */
function clearLog(): void {
  setState((s) => (s.session.log.length === 0 ? s : { ...s, session: { ...s.session, log: [] } }));
}

function logLine(line: LogLine): void {
  setState((s) => ({ ...s, session: { ...s.session, log: [...s.session.log, line].slice(-MAX_LOG) } }));
}

/** Stores what effects changed, shows their notices, plays their cues, and queues the rest. */
function commit(applied: Applied): void {
  setState((s) => {
    const dialogue = s.session.dialogue;
    return {
      ...s,
      progress: applied.progress === s.progress.current ? s.progress : { current: applied.progress },
      session: dialogue ? { ...s.session, dialogue: { ...dialogue, pending: [...dialogue.pending, ...applied.world] } } : s.session,
    };
  });
  applied.notices.forEach((n) => toast.show({ tone: 'success', title: n.title, body: n.body }));
  const shake = getState().settings.display.screenShake;
  applied.cues.forEach((c) => toPhaser.emit('camera:cue', { cue: c.cue, shake }));
}

function enterNode(scene: Scene, id: string): void {
  const node = scene.nodes[id];
  if (!node) return;
  setState((s) =>
    s.session.dialogue ? { ...s, session: { ...s.session, dialogue: { ...s.session.dialogue, node: id } } } : s,
  );
  logLine({ speaker: node.speaker, text: node.text });
  commit(applyEffects(progressNow(), node.effects));
}

/** Plays a scene from its start. Returns false when it does not exist. */
export function playScene(id: SceneId): boolean {
  const scene = sceneFor(id);
  if (!scene) return false;
  clearLog();
  setState((s) => ({
    ...s,
    session: { ...s.session, dialogue: { scene: id, node: scene.start, idle: null, pending: [] } },
  }));
  openOverlay('dialogue');
  enterNode(scene, scene.start);
  return true;
}

/** Arriving somewhere: plays the scene waiting there, if any. Returns whether one started. */
export function arriveAt(location: string): boolean {
  if (getState().session.dialogue) return false;
  const scene = enterScene(progressNow(), location);
  return scene ? playScene(scene.id) : false;
}

/** Talking to someone: their waiting scene, or their idle line. */
export function talkTo(npc: NpcId): void {
  if (getState().session.dialogue) return;
  const progress = progressNow();
  const scene = talkScene(progress, progress.currentLocation, npc);
  if (scene) {
    playScene(scene.id);
    return;
  }
  const text = NPC_IDLE[npc];
  clearLog();
  setState((s) => ({ ...s, session: { ...s.session, dialogue: { scene: null, node: 'idle', idle: { npc, text }, pending: [] } } }));
  logLine({ speaker: npc, text });
  openOverlay('dialogue');
}

/**
 * Moves the conversation on: to the next node, or through the chosen choice. A greyed-out choice
 * does nothing. At a node that leads nowhere, the scene ends.
 */
export function advance(choice?: number): void {
  const dialogue = getState().session.dialogue;
  if (!dialogue) return;
  const scene = dialogue.scene ? sceneFor(dialogue.scene) : undefined;
  const node = nodeOf(dialogue);
  if (!scene || !node || endsScene(node)) {
    endDialogue();
    return;
  }
  if (node.choices?.length) {
    const picked = choice === undefined ? undefined : node.choices[choice];
    if (!picked || !choiceOpen(progressNow(), picked)) return;
    logLine({ speaker: 'wren', text: picked.label });
    commit(applyEffects(progressNow(), picked.effects));
    enterNode(scene, picked.next);
    return;
  }
  if (node.next) enterNode(scene, node.next);
}

function endDialogue(): void {
  const dialogue = getState().session.dialogue;
  setState((s) => ({ ...s, session: { ...s.session, dialogue: null } }));
  closeOverlay('history');
  closeOverlay('dialogue');
  if (!dialogue) return;
  if (dialogue.scene) {
    const id = dialogue.scene;
    setState((s) => (s.progress.current ? { ...s, progress: { current: rules.markSeen(s.progress.current, id) } } : s));
  }
  dialogue.pending.forEach(runWorldEffect);
}

function runWorldEffect(effect: WorldEffect): void {
  switch (effect.type) {
    case 'startScene':
      playScene(effect.scene);
      break;
    case 'startSealedGame':
      openTable(effect.game, effect.then ?? null);
      break;
    case 'completeChapter': {
      const refused = finishChapter(effect.chapter);
      if (refused) toast.show({ tone: 'warning', title: 'Not yet', body: refused });
      break;
    }
  }
}

// ── Sealed tables (PRD §5.11) ────────────────────────────────────────────────

/** Opens a sealed game's board over the scene. The scene in `then` plays after a first win. */
export function openTable(game: GameId, then: SceneId | null = null): void {
  setState((s) => ({ ...s, session: { ...s.session, sealed: { game, then } } }));
  openOverlay('sealed');
}

function closeTable(): { game: GameId; then: SceneId | null } | null {
  const open = getState().session.sealed;
  setState((s) => ({ ...s, session: { ...s.session, sealed: null } }));
  closeOverlay('sealed');
  return open;
}

/**
 * Ends a game that was played through. A win marks the game's objective, adds the result to the
 * chapter's Proof Card, and plays the scene that follows (the first time). A loss just closes the
 * board: the table is still there to try again.
 */
export function finishTable(won: boolean, result: Omit<SealedResult, 'chapter' | 'at'>): void {
  const open = closeTable();
  if (!open || !won) return;
  const progress = progressNow();
  // The game's own table, whichever chapter Wren is in (the Judge's Path sits down from the menu).
  const table = LOCATIONS.find((l) => l.sealedGame === open.game);
  // The first required objective there still to do: the Gift Ring's table holds two sittings.
  const objective = table?.objectives.find((id) => objectiveFor(id)?.required && !progress.completedObjectives.includes(id));
  setState((s) => {
    if (!s.progress.current) return s;
    let next = rules.recordResult(s.progress.current, { ...result, chapter: table?.chapter ?? s.progress.current.currentChapter, at: new Date().toISOString() });
    if (objective) next = rules.completeObjective(next, objective);
    return { ...s, progress: { current: next } };
  });
  if (objective) toast.show({ tone: 'success', title: 'Goal complete', body: objectiveFor(objective)?.title ?? '' });
  if (open.then && !progressNow().seenScenes.includes(open.then)) playScene(open.then);
}

/** Gets up from the table without finishing. */
export function leaveTable(): void {
  closeTable();
}

// ── Inventory, inspection, the letter and the Codex (PRD §5.8) ─────────────────

/** Opens the close look at an item, or at a prop such as 'prop:lantern'. */
export function inspect(target: string): void {
  setState((s) => ({ ...s, session: { ...s.session, inspect: target } }));
  openOverlay('inspect');
}

export function closeInspect(): void {
  closeOverlay('inspect');
  setState((s) => ({ ...s, session: { ...s.session, inspect: null } }));
}

/**
 * The first time running drains the lamp low, say what lamp oil is for. Once per game: it is kept
 * as a flag, so it is not repeated after a reload or a later chapter.
 */
export function oilTip(): void {
  const progress = getState().progress.current;
  if (!progress || progress.flags['oil-tip']) return;
  setState((s) => (s.progress.current ? { ...s, progress: { current: rules.setFlag(s.progress.current, 'oil-tip', true) } } : s));
  toast.show({
    tone: 'info',
    title: 'Lamp oil is low',
    body: 'Save some for hints at the game tables. It fills up again while you walk, or when you rest on a bench.',
  });
}

/** Wren tried to open the fifth seal herself: it refused, and she will not earn Never Peeked. */
export function notePeeked(): void {
  setState((s) => (s.progress.current ? { ...s, progress: { current: rules.setFlag(s.progress.current, 'peeked', true) } } : s));
}

/** A purse a judge can play with: enough for a few sparks. */
const GUEST_PURSE = 5;

/**
 * The Judge's Path (PRD §5.3): straight to Chapter I's sealed table, with a guest purse and Under
 * the Hood on. A game in progress keeps its place; with none, a new one is begun quietly.
 */
export function judgesPath(): void {
  patchSettings('advanced', { underTheHood: true });
  setState((s) => {
    const progress = s.progress.current ?? rules.newProgress();
    return { ...s, progress: { current: progress.wax < GUEST_PURSE ? rules.addWax(progress, GUEST_PURSE - progress.wax) : progress } };
  });
  openTable('longWick');
}
