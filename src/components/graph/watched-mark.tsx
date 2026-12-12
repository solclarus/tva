import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

// What's not yet watched, once anything is: its picture a little darker
// and its color drained, so what's been watched stands out as the lit
// part of a collection. Before anything is watched, nothing is dimmed.
export const UNWATCHED_CLASS = "brightness-[0.6] saturate-[0.3] transition-[filter] duration-300";

export function useUnwatched(id: string): boolean {
  const watched = useWatched();
  return watched.size > 0 && !watched.has(id);
}

// In a list, a watched work's mark at its row's end, as a task list marks
// what's done: a filled circle with a check. (Pictures laid out as tiles,
// on the map and on home are dimmed instead, while not yet watched.)
export function WatchedMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 14 14" className={cn("size-4 shrink-0 text-marquee", className)}>
      <circle cx="7" cy="7" r="7" fill="currentColor" />
      <path
        d="M4.2 7.2 6.1 9 9.9 5"
        fill="none"
        stroke="var(--background)"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
