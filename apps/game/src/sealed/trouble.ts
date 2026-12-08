import { useSyncExternalStore } from 'react';

/*
 * What the sealed-table frame shows around any board (PRD §5.14, §6.4): where the table is played
 * (on Sepolia, or on the stand-in when the chain is out of reach) and the last thing that went
 * wrong, in the world's words. The engines write it; the frame reads it. Boards never need to.
 */

/** chain: on Sepolia. standIn: this build has no contracts, or nobody holds a seal. offline: the chain was unreachable. */
export type TableMode = 'chain' | 'standIn' | 'offline';

export interface Trouble {
  /** What the player reads. */
  words: string;
  /** The real reason, for Under the hood. */
  detail: string;
}

interface TableFrame {
  mode: TableMode | null;
  trouble: Trouble | null;
}

let frame: TableFrame = { mode: null, trouble: null };
const listeners = new Set<() => void>();

function update(patch: Partial<TableFrame>): void {
  frame = { ...frame, ...patch };
  listeners.forEach((l) => l());
}

export const setTableMode = (mode: TableMode | null): void => update({ mode, trouble: null });
export const reportTrouble = (trouble: Trouble): void => update({ trouble });
export const clearTrouble = (): void => update({ trouble: null });

export function useTableFrame(): TableFrame {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => frame,
  );
}
