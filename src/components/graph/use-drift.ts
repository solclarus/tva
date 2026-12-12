import { useLayoutEffect, useRef } from "react";

// How fast a drifting row of chips moves, the same whatever its length:
// Places' places and Characters' Earths alike.
const PX_PER_SECOND = 36;

// For a row that drifts by running twice over (see `place-drift`): its
// animation's duration from its width, so every row drifts at one speed.
export function useDrift<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const row = ref.current;
    if (!row) return;
    const set = () => {
      // Half the row is one run of chips: the distance one loop travels.
      row.style.animationDuration = `${row.scrollWidth / 2 / PX_PER_SECOND}s`;
    };
    set();
    const observer = new ResizeObserver(set);
    observer.observe(row);
    return () => observer.disconnect();
  }, []);
  return ref;
}
