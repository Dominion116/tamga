import type { MouseEvent } from 'react';
import { useSyncExternalStore } from 'react';

/*
 * The few real addresses Tamga has (/docs, /privacy, /terms). Everything else is the game, which
 * keeps its own screen machine and never changes the address (PRD §6.1).
 */

const NAVIGATE = 'tamga:navigate';

function subscribe(listener: () => void) {
  window.addEventListener('popstate', listener);
  window.addEventListener(NAVIGATE, listener);
  return () => {
    window.removeEventListener('popstate', listener);
    window.removeEventListener(NAVIGATE, listener);
  };
}

/** The address's path, without a trailing slash: "/docs", or "" for the game. */
export function usePath(): string {
  return useSyncExternalStore(subscribe, () => window.location.pathname.replace(/\/+$/, ''));
}

/** Goes to another of Tamga's pages without reloading. A #part scrolls to that heading. */
export function navigate(href: string): void {
  window.history.pushState(null, '', href);
  window.dispatchEvent(new Event(NAVIGATE));
  const id = new URL(href, window.location.href).hash.slice(1);
  requestAnimationFrame(() => {
    const target = id ? document.getElementById(id) : null;
    if (target) target.scrollIntoView();
    else document.querySelector('[data-scroll-top]')?.scrollTo(0, 0);
  });
}

/** For a link's onClick: an ordinary click stays in the page; a new-tab click is left to the browser. */
export function followLink(event: MouseEvent<HTMLAnchorElement>): void {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate(event.currentTarget.getAttribute('href') ?? '/');
}
