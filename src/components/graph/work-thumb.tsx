import type { WorkNode } from "@/data/works";
import { useNodeArt } from "@/lib/node-art";
import { cn } from "@/lib/utils";

import { Logo } from "./logo";
import { Poster } from "./poster";

// A work's picture, small: its poster, or its title logo on a wider tile,
// as Settings has it.
export function WorkThumb({
  work,
  poster,
  logo,
  className,
  style,
}: {
  work: WorkNode;
  // The sizes of each, as classes.
  poster: string;
  logo: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [art] = useNodeArt();
  return (
    <span
      style={style}
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-thumb bg-muted ring-1 ring-tint/15",
        art === "logo" ? logo : poster,
        className,
      )}
    >
      {art === "logo" ? <Logo work={work} /> : <Poster work={work} compact />}
    </span>
  );
}
