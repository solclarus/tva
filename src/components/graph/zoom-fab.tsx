import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { FabBar, FabDivider } from "./fab";

interface Props {
  zoom: number;
  minZoom: number;
  maxZoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  // What to show for the scale, where a percentage says little.
  readout?: string;
  className?: string;
}

// Scales are floats, so "at the limit" allows a little slack.
const EPSILON = 0.001;

export function ZoomFab({
  zoom,
  minZoom,
  maxZoom,
  onZoomIn,
  onZoomOut,
  onFit,
  readout,
  className,
}: Props) {
  const { t } = useI18n();
  const shown = readout ?? `${Math.round(zoom * 100)}%`;
  return (
    // Desktop only: phones pinch to zoom. Bottom-right, beside the centred
    // command bar, clear of the card across the top.
    <FabBar
      from="bottom"
      data-slot="command-bar"
      className={cn(
        "fixed right-6 bottom-6 z-40 hidden flex-col md:flex lg:right-4 lg:bottom-4 xl:right-[calc(var(--pane)+1rem)]",
        className,
      )}
    >
      <Button
        variant="ghost"
        size="icon"
        onClick={onZoomIn}
        disabled={zoom >= maxZoom - EPSILON}
        aria-label={t.zoomIn}
        title={t.zoomIn}
      >
        <ZoomIn className="size-4" />
      </Button>
      <button
        type="button"
        onClick={onFit}
        className="w-10 rounded-full py-1 text-center numeric text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
        // The name holds the percentage it shows, for voice control.
        aria-label={`${t.fitToView}: ${shown}`}
      >
        {shown}
      </button>
      <Button
        variant="ghost"
        size="icon"
        onClick={onZoomOut}
        disabled={zoom <= minZoom + EPSILON}
        aria-label={t.zoomOut}
        title={t.zoomOut}
      >
        <ZoomOut className="size-4" />
      </Button>
      <FabDivider vertical />
      <Button
        variant="ghost"
        size="icon"
        onClick={onFit}
        aria-label={t.fitToView}
        title={t.fitToView}
      >
        <Maximize2 className="size-4" />
      </Button>
    </FabBar>
  );
}
