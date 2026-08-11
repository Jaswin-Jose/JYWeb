"use client";

/**
 * Two tiny external stores for state that lives in the browser rather than in
 * React. Components read them with `useSyncExternalStore`, which is the
 * supported way to consume browser state — reading it in an effect and calling
 * setState triggers a cascading render on every mount.
 */

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------

export type Theme = "light" | "dark";

const THEME_KEY = "jy-theme";
const themeListeners = new Set<() => void>();

export function subscribeTheme(cb: () => void) {
  themeListeners.add(cb);
  return () => themeListeners.delete(cb);
}

export function getTheme(): Theme {
  // The inline script in the root layout has already stamped this before
  // paint when the user has made an explicit choice.
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") return attr;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

/** Hydration has no DOM to read, so assume light and correct on mount. */
export function getServerTheme(): Theme {
  return "light";
}

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private browsing with storage disabled — the theme still applies for
    // this page view, it just won't be remembered.
  }
  themeListeners.forEach((l) => l());
}

// ---------------------------------------------------------------------------
// "I prayed for this"
//
// Anonymous visitors have no row to key a vote off, so this de-duplicates per
// browser. It is a nudge, not a lock — the count is pastoral, not an election.
// ---------------------------------------------------------------------------

const PRAYED_KEY = "jy-prayed-for";
const prayedListeners = new Set<() => void>();

function readPrayed(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(PRAYED_KEY) ?? "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writePrayed(ids: string[]) {
  try {
    localStorage.setItem(PRAYED_KEY, JSON.stringify(ids));
  } catch {
    // Nothing to do — the optimistic UI still reflects the tap.
  }
  prayedListeners.forEach((l) => l());
}

export function subscribePrayed(cb: () => void) {
  prayedListeners.add(cb);
  // Keep other tabs of the same wall in sync.
  window.addEventListener("storage", cb);
  return () => {
    prayedListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function hasPrayed(id: string) {
  return readPrayed().includes(id);
}

export function markPrayed(id: string) {
  const ids = readPrayed();
  if (!ids.includes(id)) writePrayed([...ids, id]);
}

export function unmarkPrayed(id: string) {
  writePrayed(readPrayed().filter((x) => x !== id));
}
