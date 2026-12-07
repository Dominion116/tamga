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
  /** Milliseconds before it leaves by itself; 0 keeps it until dismissed. Default 4000. */
  duration?: number;
}

/** The most toasts on screen at once; older ones leave first. */
const LIMIT = 4;

let toasts: readonly Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function emit(next: readonly Toast[]) {
  toasts = next;
  listeners.forEach((listener) => listener());
}

function dismiss(id: number) {
  const timer = timers.get(id);
  if (timer !== undefined) clearTimeout(timer);
  timers.delete(id);
  if (toasts.some((t) => t.id === id)) emit(toasts.filter((t) => t.id !== id));
}

function show({ title, body, tone = 'info', duration = 4000 }: ToastInput): number {
  const id = nextId++;
  const next = [...toasts, { id, tone, title, body }];
  const overflow = next.slice(0, Math.max(0, next.length - LIMIT));
  overflow.forEach((t) => {
    const timer = timers.get(t.id);
    if (timer !== undefined) clearTimeout(timer);
    timers.delete(t.id);
  });
  emit(next.slice(-LIMIT));
  if (duration > 0) timers.set(id, setTimeout(() => dismiss(id), duration));
  return id;
}

function clear() {
  timers.forEach((timer) => clearTimeout(timer));
  timers.clear();
  emit([]);
}

/** Notifications from anywhere in the app: `toast.show({ title: 'Saved' })`. */
export const toast = { show, dismiss, clear };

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
