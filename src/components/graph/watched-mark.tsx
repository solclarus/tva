import { cn } from "@/lib/utils";

// A watched work's mark, drawn as a status rather than a badge: a filled
// circle with a check, set beside a title, a year or under a poster, never
// over the picture.
export function WatchedMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 14 14"
      className={cn("size-3.5 shrink-0 text-marquee", className)}
    >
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
