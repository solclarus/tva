import { useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { PORTRAITS } from "@/data/appearances";
import { CHARACTER_IMAGES } from "@/data/character-images";
import type { Character } from "@/data/characters";
import { EARTH_META } from "@/data/works";
import { cn } from "@/lib/utils";

// A picture from the Marvel Database, at a width that stays sharp at the
// sizes a face is drawn: a path and cache key under its image host, or a
// whole address as it was found.
const WIKI_IMAGES = "https://static.wikia.nocookie.net/marveldatabase/images/";
export function characterImageUrl(stored: string) {
  if (stored.startsWith("https://")) return stored;
  const [path, cacheKey] = stored.split("?");
  return `${WIKI_IMAGES}${path}/revision/latest/scale-to-width-down/160?cb=${cacheKey}`;
}

function initials(character: Character) {
  return character.name
    .split("/")[0]
    .split(/\s+/)
    .filter((word) => /^[A-Z]/.test(word))
    .slice(0, 2)
    .map((word) => word[0])
    .join("");
}

export function Portrait({
  character,
  className,
  style,
}: {
  character: Character;
  className?: string;
  style?: React.CSSProperties;
}) {
  const sources = [
    CHARACTER_IMAGES[character.id] && characterImageUrl(CHARACTER_IMAGES[character.id]),
    PORTRAITS[character.id] && `https://image.tmdb.org/t/p/w185${PORTRAITS[character.id]}`,
  ].filter((s): s is string => !!s);
  const [failed, setFailed] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const source = sources[failed];
  return (
    <span
      aria-hidden
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-card text-xs font-semibold text-foreground/80",
        EARTH_META[character.earth].cardClass,
        className,
      )}
      style={style}
    >
      {source
        ? !loaded && <Skeleton className="absolute inset-0 rounded-none" />
        : initials(character)}
      {source && (
        <img
          key={source}
          src={source}
          alt=""
          loading="lazy"
          decoding="async"
          // The wiki's are mostly posters: keep the face, near the top. Its
          // image host turns away requests that say nowhere they're from,
          // so the referrer stays.
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false);
            setFailed((n) => n + 1);
          }}
          className={cn(
            "absolute inset-0 size-full object-cover object-[50%_15%] transition-opacity duration-300",
            loaded ? "opacity-100" : "opacity-0",
          )}
        />
      )}
    </span>
  );
}
