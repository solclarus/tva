import { useEffect, useState } from "react";

import { motionMs } from "./motion";

// Steps through `length` items every `ms`, round and round, while `on`; it
// rests on the first with reduced motion, and while the tab is hidden.
export function useCycle(length: number, ms: number, on: boolean): number {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!on || length < 2 || motionMs(1) === 0) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") setIndex((i) => (i + 1) % length);
    }, ms);
    return () => clearInterval(timer);
  }, [length, ms, on]);
  return index % Math.max(1, length);
}
