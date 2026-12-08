import { useState } from "react";

import type { EarthId } from "@/data/works";
import type { ListFocus } from "@/lib/url-state";

// What the card at the top shows: a work (with its watch-first list or its
// characters folded out, or neither), a route or a character (their works
// always listed), or the viewer's progress.
export type WorkPanel = "before" | "cast";
export type CardSize = "small" | "medium" | "large";
export const CARD_SIZES: CardSize[] = ["small", "medium", "large"];
export type CardView =
  | { kind: "work"; id: string; panel: WorkPanel | null }
  | { kind: "route"; id: string }
  | { kind: "character"; id: string }
  | { kind: "progress" }
  // An Earth's people, from the characters view; the Earth is focused there.
  | { kind: "earth"; id: EarthId };

// The card is the one place a selection lives, and it never switches the
// map or list behind it. Picking a work from its list moves the card to
// that work and remembers where it came from, so ‹ steps back; ✕ (or
// picking anything outside the card) starts over. On phones and tablets it
// can fold to a bar instead, keeping the selection.
export function useCard(initial: { selectedId: string | null; listFocus: ListFocus | null }) {
  const [current, setCurrent] = useState<CardView | null>(() => {
    const focus = initial.listFocus;
    if (focus?.kind === "route") return { kind: "route", id: focus.id };
    if (focus?.kind === "character") return { kind: "character", id: focus.id };
    if (focus?.kind === "progress") return { kind: "progress" };
    if (focus?.kind === "earth") return { kind: "earth", id: focus.id };
    if (focus?.kind === "before") return { kind: "work", id: focus.id, panel: "before" };
    return initial.selectedId ? { kind: "work", id: initial.selectedId, panel: null } : null;
  });
  const [history, setHistory] = useState<CardView[]>([]);
  const [size, setSize] = useState<CardSize>("large");

  const selectedId = current?.kind === "work" ? current.id : null;
  const startOver = (next: CardView | null) => {
    setCurrent(next);
    setHistory([]);
  };

  return {
    current,
    selectedId,
    previous: history.at(-1) ?? null,
    // From the map, the list or search: a fresh card, or none.
    select: (id: string | null) => startOver(id ? { kind: "work", id, panel: null } : null),
    openRoute: (id: string) => startOver({ kind: "route", id }),
    openProgress: () => startOver({ kind: "progress" }),
    openEarth: (id: EarthId) => startOver({ kind: "earth", id }),
    // From search, a fresh card; from a work's card, one ‹ leads back from.
    openCharacter: (id: string, from: "search" | "card") => {
      if (from === "card" && current) setHistory((stack) => [...stack, current]);
      else setHistory([]);
      setCurrent({ kind: "character", id });
    },
    pick: (id: string) => {
      if (current) setHistory((stack) => [...stack, current]);
      setCurrent({ kind: "work", id, panel: null });
    },
    back: () => {
      setCurrent(history.at(-1) ?? null);
      setHistory((stack) => stack.slice(0, -1));
    },
    size,
    resize: (step: -1 | 1) =>
      setSize((now) => CARD_SIZES[Math.min(2, Math.max(0, CARD_SIZES.indexOf(now) + step))]),
    // Folding out a list wants the whole card.
    setSize,
    // The two fold out like tabs: one at a time, and again to fold away.
    togglePanel: (panel: WorkPanel) =>
      setCurrent((view) =>
        view?.kind === "work" ? { ...view, panel: view.panel === panel ? null : panel } : view,
      ),
    close: () => startOver(null),
    escape: () => {
      if (current?.kind === "work" && current.panel) setCurrent({ ...current, panel: null });
      else startOver(null);
    },
    // For the URL: an open list, a route or the progress card, as before.
    listFocus: (current?.kind === "route" || current?.kind === "character"
      ? { kind: current.kind, id: current.id }
      : current?.kind === "progress"
        ? { kind: "progress" }
        : current?.kind === "earth"
          ? { kind: "earth", id: current.id }
          : current?.kind === "work" && current.panel === "before"
            ? { kind: "before", id: current.id }
            : null) satisfies ListFocus | null,
  };
}
