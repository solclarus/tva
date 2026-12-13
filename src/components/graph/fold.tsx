import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

// A group that folds wherever it's pressed but on its works or people (see
// `useFoldClicks`): lit, with a pointer, while pointed at anywhere else.
export const FOLD_AREA =
  "-mx-2 cursor-pointer rounded-surface px-2 py-1 transition-colors [&:has(li:hover)]:cursor-auto [&:hover:not(:has(li:hover))]:bg-tint/6";

// A group's heading as the button that folds it, for the keyboard as well:
// its chevron, its own row, and a line under it if it has one. Folded, it's
// a band of its own, easy to find again.
export function FoldButton({
  open,
  onToggle,
  below,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  below?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className={cn(
        "-mx-1 flex w-[calc(100%+0.5rem)] flex-col gap-1 rounded-surface px-2 py-1.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none",
        !open && "bg-tint/6",
      )}
    >
      <span className="flex w-full items-center gap-2">
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform",
            !open && "-rotate-90",
          )}
          aria-hidden
        />
        {children}
      </span>
      {below && <span className="w-full truncate pl-6 text-xs text-muted-foreground">{below}</span>}
    </button>
  );
}

// A pointer's click anywhere in a group but on something of its own to
// press (a work, a character, a button) folds it away or opens it again:
// one listener on the whole list, each group marked `data-fold` with its
// key. A keyboard has the group's heading, a button. Nothing folds while
// text is being selected.
export function useFoldClicks<T extends HTMLElement>(toggle: (key: string) => void) {
  const ref = useRef<T>(null);
  const latest = useRef(toggle);
  useEffect(() => {
    latest.current = toggle;
  });
  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element;
      if (target.closest("button, a, input, label, [role='button']")) return;
      if (window.getSelection()?.toString()) return;
      const key = target.closest<HTMLElement>("[data-fold]")?.dataset.fold;
      if (key) latest.current(key);
    };
    list.addEventListener("click", onClick);
    return () => list.removeEventListener("click", onClick);
  }, []);
  return ref;
}
