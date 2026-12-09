import { useSyncExternalStore } from "react";

// Which floating layer is open — the view menu, the menu panel, the command
// palette, About, the progress picture — if any. One at a time: opening one closes the rest. The
// name also sits on <body data-overlay>, so CSS can quiet what's beneath
// (the map's tooltips; on narrow screens, the card the panel would cover).
export type Overlay = "pages" | "view" | "menu" | "palette" | "about" | "share";

let current: Overlay | null = null;
const listeners = new Set<() => void>();

function set(next: Overlay | null) {
  if (next === current) return;
  current = next;
  if (next) document.body.dataset.overlay = next;
  else delete document.body.dataset.overlay;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// Opens it, closing whatever else is open.
export function openOverlay(name: Overlay) {
  set(name);
}

// Closes whatever is open: moving to another screen leaves no menu behind.
export function closeOverlays() {
  set(null);
}

// Opens it, or closes it if it's the one open (a shortcut's toggle).
export function toggleOverlay(name: Overlay) {
  set(current === name ? null : name);
}

export function useOverlay(name: Overlay): [boolean, (open: boolean) => void] {
  const open = useSyncExternalStore(subscribe, () => current === name);
  return [
    open,
    (next) => {
      if (next) set(name);
      else if (current === name) set(null);
    },
  ];
}
