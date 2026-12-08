import type { DialogueNode, GameId, NpcId, Scene, SceneId } from '@tamga/content';
import { GAME_NAMES, locationsFor, NPC_IDLE, objectiveFor, sceneFor } from '@tamga/content';
import { toast } from '../components/ui/toast';
import { toPhaser } from '../phaser/bridge';
import { closeOverlay, finishChapter, openOverlay } from './actions';
import type { Progress } from './progress';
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
const TOAST_MS = 3200;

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
  applied.notices.forEach((n) => toast.show({ tone: 'success', title: n.title, body: n.body, duration: TOAST_MS }));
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
      playSealedGameStandIn(effect.game);
      break;
    case 'completeChapter': {
      const refused = finishChapter(effect.chapter);
      if (refused) toast.show({ tone: 'warning', title: 'Not yet', body: refused, duration: TOAST_MS });
      break;
    }
  }
}

/**
 * Until the sealed boards arrive (Phase 7), the table plays itself: the game's objective is marked
 * done so the story can go on, and a toast says so.
 */
function playSealedGameStandIn(game: GameId): void {
  const progress = progressNow();
  const table = locationsFor(progress.currentChapter).find((l) => l.sealedGame === game);
  const objective = table?.objectives.find((id) => objectiveFor(id)?.required);
  setState((s) =>
    s.progress.current && objective ? { ...s, progress: { current: rules.completeObjective(s.progress.current, objective) } } : s,
  );
  toast.show({
    title: GAME_NAMES[game],
    body: 'The sealed table opens in Phase 7. For now the Square plays it through, and the wick burns out fair.',
    duration: 5000,
  });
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
