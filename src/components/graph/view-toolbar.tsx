import { ListFilter } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useI18n } from "@/lib/i18n";
import { useOverlay } from "@/lib/overlay";
import { cn } from "@/lib/utils";

import { BarTip } from "./fab";
import { FilterDot, FilterSection, PILL_CLASS, Segmented } from "./filter-controls";
import {
  isFiltered,
  isWorksDisplay,
  CHARACTER_LAYOUTS,
  LAYOUTS,
  ordersFor,
  showsWorks,
  viewOf,
  VIEWS,
  type ViewControlsProps,
} from "./views";

// The View panel's controls (see views.ts) laid out along the top, for the
// widest screens, in two parts: where to look, in the bar at the left; and
// what only this screen offers, in a bar of its own at the right (for the
// works, map or list, the order and the filters, which open from a button of
// their own; for the characters, their layout). Nothing, where a screen
// offers nothing.
export function ViewToolbar({
  part,
  mode,
  onModeChange,
  display,
  onDisplayChange,
  media,
  onMediaChange,
  grouping,
  onVisibleChange,
  onPhasesChange,
  onGroupByChange,
}: ViewControlsProps & { part: "pages" | "format" }) {
  const { t } = useI18n();
  const view = viewOf(display);
  const [open, setOpen] = useOverlay("view");
  const filtered = isFiltered(media, grouping);

  if (part === "pages")
    return (
      <Segmented
        inline
        label={t.displayLabel}
        value={view}
        onChange={onDisplayChange}
        // Home is the TVA mark at the bar's start, not a choice of its own.
        options={VIEWS.filter((v) => v.value !== "home").map((v) => ({
          ...v,
          label: t[v.label],
        }))}
      />
    );
  if (view !== "characters" && !(showsWorks(view) && isWorksDisplay(display))) return null;
  return (
    <div className="flex items-center gap-2">
      {view === "characters" && (
        <>
          <Segmented
            inline
            label={t.layoutLabel}
            value={display}
            onChange={onDisplayChange}
            options={CHARACTER_LAYOUTS.map((l) => ({ ...l, label: t[l.label] }))}
          />
        </>
      )}
      {showsWorks(view) && isWorksDisplay(display) && (
        <>
          <Segmented
            inline
            label={t.layoutLabel}
            value={display}
            onChange={onDisplayChange}
            options={LAYOUTS.map((l) => ({ ...l, label: t[l.label] }))}
          />
          <Segmented
            inline
            label={t.orderLabel}
            value={mode}
            onChange={onModeChange}
            options={ordersFor(display).map((o) => ({ ...o, label: t[o.label] }))}
          />
          <BarTip label={t.filterSection} side="bottom">
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger
                aria-label={filtered ? `${t.filterSection} (${t.filtered})` : t.filterSection}
                className={cn(
                  PILL_CLASS,
                  "relative bg-black/30 hover:bg-black/40",
                  filtered && "text-foreground",
                )}
              >
                <ListFilter className="size-3.5" />
                {filtered && <FilterDot />}
              </PopoverTrigger>
              <PopoverContent
                side="bottom"
                align="end"
                sideOffset={12}
                className="flex max-h-[min(80dvh,40rem)] w-[min(24rem,calc(100vw-2rem))] flex-col gap-3 overflow-y-auto overscroll-contain"
              >
                <FilterSection
                  media={media}
                  onMediaChange={onMediaChange}
                  grouping={grouping}
                  onVisibleChange={onVisibleChange}
                  onPhasesChange={onPhasesChange}
                  onGroupByChange={onGroupByChange}
                />
              </PopoverContent>
            </Popover>
          </BarTip>
        </>
      )}
    </div>
  );
}
