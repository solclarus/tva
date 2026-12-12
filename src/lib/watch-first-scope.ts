import { storedState } from "./stored-state";

// How much a card lists: for a work's Watch first, everything it builds on,
// however far back, or only what it builds on directly; for a route, its
// own works, or everything they build on too. Each remembered on the
// device; a route starts on its own works, being a short path by design.
export type WatchFirstScope = "all" | "direct";

const scopeStore = (key: string, initial: WatchFirstScope) =>
  storedState<WatchFirstScope>(
    key,
    (raw) => (raw === "all" || raw === "direct" ? raw : initial),
    (value) => value,
  );

export const useWatchFirstScope = scopeStore("marvel-timeline:watch-first-scope", "all").use;
export const useRouteScope = scopeStore("marvel-timeline:route-scope", "direct").use;
