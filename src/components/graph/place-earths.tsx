import type { Spot } from "@/data/locations";
import { WORK_BY_ID } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { EarthTag } from "./medium-badge";
import { WorkTile } from "./work-row";

// A place's works, Earth by Earth: whose world it is there and what's set
// there, so the same streets can be read side by side. Not who's there:
// a work's cast isn't who went to each of its places.
export function PlaceEarths({
  spot,
  name,
  selectedId,
  onSelect,
  className,
}: {
  spot: Spot;
  // The place's name, for its lists'.
  name: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
}) {
  const { t, earthLabel } = useI18n();
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {spot.earths.map(({ earth, works }) => {
        return (
          <section key={earth} aria-label={earthLabel(earth)} className="flex flex-col gap-2">
            <h3 className="flex items-center gap-2 text-xs">
              <EarthTag earth={earth} small />
              <span className="truncate font-normal text-muted-foreground">
                {t.earthHome[earth]}
              </span>
            </h3>
            <ol
              aria-label={`${t.worksHere(name)} · ${earthLabel(earth)}`}
              // Side by side, as tiles: its poster, title and year.
              className="-mx-1 flex snap-x scrollbar-none gap-1 overflow-x-auto overscroll-x-contain px-1 [&>li]:w-24 [&>li]:shrink-0 [&>li]:snap-start"
            >
              {works.map((id) => (
                <WorkTile
                  key={id}
                  work={WORK_BY_ID.get(id)!}
                  selected={id === selectedId}
                  onSelect={() => onSelect(id)}
                  id={`place-${earth}-${id}`}
                />
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
