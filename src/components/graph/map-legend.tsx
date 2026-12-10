import type { EdgeKind } from "@/data/works";
import { useI18n, type MessageKey } from "@/lib/i18n";

import { EDGE_STYLE } from "./graph-edges";

export const EDGE_LEGEND: Array<{ style: EdgeKind; label: MessageKey; detail?: MessageKey }> = [
  { style: "prerequisite", label: "linePrerequisite", detail: "linePrerequisiteDetail" },
  { style: "reference", label: "lineReference", detail: "lineReferenceDetail" },
];

export function LineSample({ style }: { style: EdgeKind }) {
  const { stroke, width, dash } = EDGE_STYLE[style];
  return (
    <svg width="24" height="8" aria-hidden className="shrink-0">
      <line
        x1="1"
        y1="4"
        x2="23"
        y2="4"
        stroke={stroke}
        strokeWidth={width * 0.6}
        strokeDasharray={dash ? "3 3" : undefined}
        strokeLinecap="round"
      />
    </svg>
  );
}

// What the two kinds of line mean, kept on the connections map so a first
// look needn't go to the menu for it. It steps aside for the card.
export function MapLegend() {
  const { t } = useI18n();
  return (
    <ul
      aria-label={t.linesPage}
      className="pointer-events-none fixed top-4 left-4 z-30 flex flex-col gap-1 rounded-surface bg-background/70 px-3 py-2 text-xs text-muted-foreground backdrop-blur md:top-auto md:bottom-6 md:left-6 lg:bottom-4 lg:left-4"
    >
      {EDGE_LEGEND.map(({ style, label, detail }) => (
        <li key={style} className="flex items-center gap-2">
          <LineSample style={style} />
          <span className="text-foreground/85">{t[label]}</span>
          {detail && <span className="max-md:hidden">· {t[detail]}</span>}
        </li>
      ))}
    </ul>
  );
}
