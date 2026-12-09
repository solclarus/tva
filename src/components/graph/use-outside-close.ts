import { useEffect, useRef, type RefObject } from "react";

// Closes a card when something outside it is clicked: not when the press
// was a drag (panning the map), nor when the click picked something else
// for the card to show (its key changes), nor inside the card's own popups
// or on the bars (their menus, search and zoom work beside the card).
export function useOutsideClose(
  ref: RefObject<Element | null>,
  open: boolean,
  key: string,
  onClose: () => void,
) {
  const keyRef = useRef(key);
  const closeRef = useRef(onClose);
  useEffect(() => {
    keyRef.current = key;
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    let down: { x: number; y: number; key: string } | null = null;
    const onDown = (event: PointerEvent) => {
      down = null;
      const target = event.target as Element | null;
      if (!target || ref.current?.contains(target)) return;
      if (
        target.closest('[data-slot="popover-content"], [data-slot="command-bar"], [role="dialog"]')
      )
        return;
      down = { x: event.clientX, y: event.clientY, key: keyRef.current };
    };
    const onClick = (event: MouseEvent) => {
      const pressed = down;
      down = null;
      if (!pressed || Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > 6) return;
      // After the click has had its say: if it picked something else, the
      // card shows that instead of closing.
      setTimeout(() => {
        if (keyRef.current === pressed.key) closeRef.current();
      });
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("click", onClick);
    };
  }, [open, ref]);
}
