import { CheckCheck, ListFilter } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useI18n } from "@/lib/i18n";
import { useNodeArt } from "@/lib/node-art";
import { useOverlay } from "@/lib/overlay";
import { cn } from "@/lib/utils";

import { BarTip } from "./fab";
import { FilterDot, FilterSection, PILL_CLASS, Segmented } from "./filter-controls";
import {
  picksWorks,
  ARTS,
  showsArt,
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
  selecting,
  onSelectingChange,
}: ViewControlsProps & { part: "pages" | "format" }) {
  const { t } = useI18n();
  const view = viewOf(display);
  const [open, setOpen] = useOverlay("view");
  const filtered = isFiltered(media, grouping);
  const [art, setArt] = useNodeArt();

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
  if (view !== "characters" && !(showsWorks(view) && isWorksDisplay(display)) && !showsArt(view))
    return null;
  return (
    <div className="flex items-center gap-2">
      {showsArt(view) && (
        <Segmented
          inline
          label={t.nodeArt}
          value={art}
          onChange={setArt}
          options={ARTS.map((a) => ({ ...a, label: t[a.label] }))}
        />
      )}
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
          {picksWorks(display) && (
            // Picking several to mark at once, from the list or tiles.
            <BarTip label={selecting ? t.selectStop : t.selectWorks} side="bottom">
              <button
                type="button"
                onClick={() => onSelectingChange(!selecting)}
                aria-pressed={selecting}
                aria-label={t.selectWorks}
                className={cn(
                  PILL_CLASS,
                  "bg-black/30 hover:bg-black/40",
                  selecting && "bg-marquee/20 text-foreground",
                )}
              >
                <CheckCheck className="size-3.5" />
              </button>
            </BarTip>
          )}
        </>
      )}
    </div>
  );
}
