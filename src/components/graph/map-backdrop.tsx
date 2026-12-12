import type { GroupBy } from "@/lib/graph/groups";
import type {
  computeGroupCards,
  computePhaseBands,
  computeSagaBands,
  computeTimelineBackdrop,
} from "@/lib/graph/layout";
import { useI18n } from "@/lib/i18n";

import { BorderLabel } from "./border-label";

interface Props {
  groupBy: GroupBy;
  groupCards: ReturnType<typeof computeGroupCards>;
  phaseBands: ReturnType<typeof computePhaseBands>;
  sagaBands: ReturnType<typeof computeSagaBands>;
  timeline: ReturnType<typeof computeTimelineBackdrop>;
  focusedCardKey: string | undefined;
  pinnedId: string | null;
  onTogglePinned: (id: string) => void;
}

const box = (b: { top?: number; height?: number; left: number; width: number }) => ({
  ...(b.top !== undefined && { top: `${b.top}%`, height: `${b.height}%` }),
  left: `${b.left}%`,
  width: `${b.width}%`,
});

// Everything drawn behind the edges and posters: franchise/Earth cards, MCU
// saga frames and phase bands, and (in timeline modes) the decade bands,
// year rows, month columns and today's mark. The timelines' year and month
// labels float over the map instead (see TimelineLabels).
export function MapBackdrop({
  groupBy,
  groupCards,
  phaseBands,
  sagaBands,
  timeline,
  focusedCardKey,
  pinnedId,
  onTogglePinned,
}: Props) {
  const { t, groupLabel } = useI18n();
  return (
    <>
      {groupCards.map((card) => (
        <div
          key={card.key}
          className={`absolute rounded-surface border-2 border-dashed transition-colors ${card.key === focusedCardKey ? "bg-tint/10" : "bg-tint/3"} ${card.cardClass}`}
          style={box(card)}
        >
          <BorderLabel
            dot={{ className: card.colorClass }}
            centered={card.singleColumn}
            pinned={pinnedId === `group:${card.key}`}
            onToggle={() => onTogglePinned(`group:${card.key}`)}
          >
            {groupLabel(groupBy, card.key)}
          </BorderLabel>
        </div>
      ))}
      {sagaBands.map((band) => (
        <div
          key={band.saga}
          className="absolute rounded-surface border border-tint/30 bg-tint/2.5"
          style={box(band)}
        >
          <BorderLabel dot={{ className: "bg-tint/70" }}>{t.saga(band.saga)}</BorderLabel>
        </div>
      ))}
      {phaseBands.map((band) => (
        <div
          key={band.phase}
          className="absolute rounded-surface border-2"
          style={{ ...box(band), backgroundColor: band.color, borderColor: band.borderColor }}
        >
          <BorderLabel
            dot={{ color: band.borderColor }}
            centered={band.singleColumn}
            pinned={pinnedId === `phase:${band.phase}`}
            onToggle={() => onTogglePinned(`phase:${band.phase}`)}
          >
            {t.phase(band.phase)}
          </BorderLabel>
        </div>
      ))}
      {/* A lane per franchise or Earth, washed faintly in its color, its
          color down its left edge, a hairline between lanes. */}
      {timeline?.lanes.map((lane, i) => (
        <div
          key={lane.key}
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 ${i > 0 ? "border-t border-tint/8" : ""}`}
          style={{ top: `${lane.top}%`, height: `${lane.bottom - lane.top}%` }}
        >
          <div
            className={`absolute inset-0 opacity-[0.07] in-[.light]:opacity-[0.1] ${lane.colorClass}`}
          />
          <div className={`absolute inset-y-0 left-0 w-1 opacity-60 ${lane.colorClass}`} />
        </div>
      ))}
      {/* Each year's start, a decade's a little stronger. */}
      {timeline?.years.map((year) => (
        <div
          key={year.year}
          aria-hidden
          className={`pointer-events-none absolute inset-y-0 w-px ${year.decade ? "bg-tint/16" : "bg-tint/6"}`}
          style={{ left: `${year.x}%` }}
        />
      ))}
      {/* A series' run on screen, first episode to last, in its lane's color. */}
      {timeline?.runs.map((run) => (
        <div
          key={run.id}
          aria-hidden
          className={`pointer-events-none absolute h-1 -translate-y-1/2 rounded-full opacity-70 ${run.colorClass}`}
          style={{ left: `${run.left}%`, width: `${run.right - run.left}%`, top: `${run.y}%` }}
        />
      ))}
      {timeline?.today && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-marquee"
          style={{ left: `${timeline.today.x}%` }}
        >
          <span className="absolute top-2 left-2 rounded-full bg-marquee px-2 font-mono text-xs font-medium text-background">
            {t.today}
          </span>
        </div>
      )}
    </>
  );
}
