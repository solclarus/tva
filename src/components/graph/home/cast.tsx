import { Users } from "lucide-react";
import { useRef } from "react";

import { CANVAS, CIRCLES, faceOf, placeCharacters } from "@/lib/character-venn";
import { worksCount } from "@/lib/characters";
import { useI18n } from "@/lib/i18n";
import { useCycle } from "@/lib/use-cycle";
import { useNear } from "@/lib/use-near";
import { useSize } from "@/lib/use-size";
import { cn } from "@/lib/utils";

import { EarthTag } from "../medium-badge";
import { Portrait } from "../portrait";
import { FOCUS, OpenCue } from "./shared";

const PLACED = placeCharacters();
const COUNT = new Map<string, number>();
for (const p of PLACED) COUNT.set(p.character.earth, (COUNT.get(p.character.earth) ?? 0) + 1);
// The Earths it moves between, the most crowded first.
const TOUR = CIRCLES.filter((c) => (COUNT.get(c.earth) ?? 0) >= 2)
  .sort((a, b) => COUNT.get(b.earth)! - COUNT.get(a.earth)!)
  .slice(0, 8);
const SHOW_MS = 4200;

// The characters' map in small, its faces as large as the map's own (in
// its pixels); still with reduced motion, on the MCU's Earth.
export function Cast({ onOpenCharacters }: { onOpenCharacters: () => void }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const { width, height } = useSize(ref);
  const near = useNear(ref);
  const index = useCycle(TOUR.length, SHOW_MS, near);
  const circle = TOUR[index];
  const scale = circle ? Math.min(width, height) / (circle.r * 2.15) : 1;
  return (
    // The whole picture is a way into the map, as the globe is.
    <button
      type="button"
      onClick={onOpenCharacters}
      className={cn(
        "group relative flex min-h-0 w-full flex-1 cursor-pointer flex-col items-center gap-3 rounded-item",
        FOCUS,
      )}
    >
      <div ref={ref} aria-hidden className="relative min-h-0 w-full flex-1 overflow-hidden">
        {circle && width > 0 && (
          <div
            className="absolute top-0 left-0 origin-top-left transition-transform duration-1200 ease-in-out motion-reduce:transition-none"
            style={{
              width: CANVAS.width,
              height: CANVAS.height,
              transform: `translate(${width / 2 - circle.x * scale}px, ${height / 2 - circle.y * scale}px) scale(${scale})`,
            }}
          >
            {CIRCLES.map((c) => (
              <span
                key={c.earth}
                className={cn(
                  "absolute rounded-full border-2 transition-colors duration-1000",
                  c.earth === circle.earth
                    ? "border-marquee/50 bg-marquee/5"
                    : "border-tint/20 bg-tint/5",
                )}
                style={{ left: c.x - c.r, top: c.y - c.r, width: c.r * 2, height: c.r * 2 }}
              />
            ))}
            {PLACED.map(({ character, x, y }) => {
              const size = faceOf(worksCount(character.id));
              return (
                <Portrait
                  key={character.id}
                  character={character}
                  className="absolute border-2 border-card shadow-sm"
                  style={{ left: x - size / 2, top: y - size / 2, width: size, height: size }}
                />
              );
            })}
          </div>
        )}
        {circle && (
          // The Earth it's on, fading in as it arrives.
          <EarthTag
            key={circle.earth}
            earth={circle.earth}
            className="absolute top-1 left-1/2 -translate-x-1/2 animate-in bg-background/70 text-xs fade-in"
          />
        )}
      </div>
      <span className="shrink-0">
        <OpenCue icon={Users}>{t.homeOpenCharacters}</OpenCue>
      </span>
    </button>
  );
}
