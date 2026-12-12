import { useWatched } from "@/lib/watched";

// What's not yet watched, once anything is: its picture a little darker
// and its color drained, so what's been watched stands out as the lit
// part of a collection. Before anything is watched, nothing is dimmed.
export const UNWATCHED_CLASS = "brightness-[0.6] saturate-[0.3] transition-[filter] duration-300";

export function useUnwatched(id: string): boolean {
  const watched = useWatched();
  return watched.size > 0 && !watched.has(id);
}
