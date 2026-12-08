import { useRef } from "react";

// Handlers for a view's ground: a tap on it (not a drag that turned or
// panned the view, which ends in a click too) lets go of what's picked, as
// on the works map. What's on the ground stops its own clicks.
export function useTapAway(onTap: (event: React.MouseEvent) => void) {
  const down = useRef<{ x: number; y: number } | null>(null);
  return {
    role: "presentation" as const,
    onPointerDown: (event: React.PointerEvent) => {
      down.current = { x: event.clientX, y: event.clientY };
    },
    onClick: (event: React.MouseEvent) => {
      const from = down.current;
      // More than a few pixels between press and release is a drag.
      if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) > 6) return;
      onTap(event);
    },
  };
}
