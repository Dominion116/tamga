import { useSyncExternalStore } from 'react';

export type ToastTone = 'info' | 'success' | 'warning' | 'danger';

export interface Toast {
  id: number;
  tone: ToastTone;
  title: string;
  body?: string;
}

export interface ToastInput {
  title: string;
  body?: string;
  tone?: ToastTone;
  /** Milliseconds before it leaves by itself, 5000 at least; 0 keeps it until dismissed, as problems are by default. */
  duration?: number;
}

/** Long enough to notice and read. */
const MIN_MS = 5000;
/** The most toasts on screen at once; older ones leave first. */
const LIMIT = 4;

let toasts: readonly Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();
/** Toasts being read (pointed at or focused): their time starts again afterwards. */
const held = new Set<number>();

function emit(next: readonly Toast[]) {
  toasts = next;
  listeners.forEach((listener) => listener());
}

function dismiss(id: number) {
  const timer = timers.get(id);
  if (timer !== undefined) clearTimeout(timer);
  timers.delete(id);
  held.delete(id);
  if (toasts.some((t) => t.id === id)) emit(toasts.filter((t) => t.id !== id));
}

function show({ title, body, tone = 'info', duration = tone === 'danger' ? 0 : MIN_MS }: ToastInput): number {
  const id = nextId++;
  const next = [...toasts, { id, tone, title, body }];
  const overflow = next.slice(0, Math.max(0, next.length - LIMIT));
  overflow.forEach((t) => {
    const timer = timers.get(t.id);
    if (timer !== undefined) clearTimeout(timer);
    timers.delete(t.id);
  });
  emit(next.slice(-LIMIT));
  if (duration > 0) timers.set(id, setTimeout(() => dismiss(id), Math.max(MIN_MS, duration)));
  return id;
}

/** Keeps a toast while someone is reading it. One that never leaves by itself is not affected. */
function hold(id: number) {
  const timer = timers.get(id);
  if (timer === undefined) return;
  clearTimeout(timer);
  timers.delete(id);
  held.add(id);
}

function release(id: number) {
  if (held.delete(id)) timers.set(id, setTimeout(() => dismiss(id), MIN_MS));
}

function clear() {
  timers.forEach((timer) => clearTimeout(timer));
  timers.clear();
  held.clear();
  emit([]);
}

/** Notifications from anywhere in the app: `toast.show({ title: 'Saved' })`. */
export const toast = { show, dismiss, clear, hold, release };

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const snapshot = () => toasts;

export function useToasts(): readonly Toast[] {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
