import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import {
  CheckCheck,
  Earth,
  ListFilter,
  Map as MapIcon,
  Orbit,
  SlidersHorizontal,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useI18n } from "@/lib/i18n";
import { useNodeArt } from "@/lib/node-art";
import { useOverlay } from "@/lib/overlay";
import { flatOf, usePlacesScale } from "@/lib/places-scale";
import { cn } from "@/lib/utils";

import { BarTip, RowTip, SIDEBAR_LABEL, SIDEBAR_ROW, type TipSide } from "./fab";
import { FilterDot, FilterSection, PILL_CLASS, SectionLabel, Segmented } from "./filter-controls";
import { toneOf } from "./icon-tones";
import {
  picksWorks,
  ARTS,
  showsArt,
  isFiltered,
  isWorksDisplay,
  layoutsFor,
  ordersFor,
  viewOf,
  VIEWS,
  type View,
  type ViewControlsProps,
} from "./views";

// Everything about what's shown, in one panel (see views.ts): where to
// look, then, for the works, how: map or list, the order, how works are
// drawn and the filters. The bar keeps a single button, marked
// when a filter is on; on the widest screens the sidebar lays the same out
// down the left instead.
export function ViewMenu({
  mode,
  onModeChange,
  display,
  onDisplayChange,
  media,
  onMediaChange,
  grouping,
  onVisibleChange,
  onGroupByChange,
  selecting,
  onSelectingChange,
  side,
  tip,
  part,
}: ViewControlsProps & {
  // Where the panel opens: above the bottom bar, or left of the side one.
  side: "top" | "left";
  // Where its name shows on hover.
  tip: TipSide;
  // Which half of the controls: the screens to move between, or how the
  // works are laid out and filtered (only on the works' screens).
  part: "pages" | "format";
}) {
  const { t } = useI18n();
  const view = viewOf(display);
  const [open, setOpen] = useOverlay(part === "pages" ? "pages" : "view");
  const controls = {
    mode,
    onModeChange,
    display,
    onDisplayChange,
    media,
    onMediaChange,
    grouping,
    onVisibleChange,
    onGroupByChange,
    selecting,
    onSelectingChange,
  };
  const filtered = isFiltered(media, grouping);
  const layouts = layoutsFor(view);
  const [art] = useNodeArt();
  if (part === "format" && layouts.length === 0 && !showsArt(view)) return null;
  // The pages' button shows the screen itself; the format's, the layout (or,
  // with no layouts, how the works are drawn).
  const shown =
    part === "pages"
      ? (VIEWS.find((v) => v.value === view) ?? VIEWS[0])
      : (layouts.find((l) => l.value === display) ?? ARTS.find((a) => a.value === art)!);

  return (
    <BarTip label={part === "pages" ? t.pagesButton : t.viewButton} side={tip}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={<Button variant="ghost" size="icon" className="relative" />}
          aria-label={
            part === "pages"
              ? t.pagesLabel(t[shown.label])
              : `${t.viewLabel(t[shown.label])}${filtered ? ` (${t.filtered})` : ""}`
          }
        >
          {/* The screens' button shows the screen; the view's is one tool,
              the same on every screen, whatever it lays out there. */}
          {part === "pages" ? (
            <shown.icon className="size-4" style={toneOf(shown.icon)} />
          ) : (
            <SlidersHorizontal className="size-4" />
          )}
          {part === "format" && filtered && <FilterDot />}
        </PopoverTrigger>
        <PopoverContent
          side={side}
          align={side === "top" ? "center" : "start"}
          sideOffset={14}
          className={cn(
            "flex max-h-[min(80dvh,42rem)] flex-col gap-3 overflow-y-auto overscroll-contain",
            // The pages stand in a column of their own, a narrow panel.
            part === "pages" ? "w-48 p-2" : "w-[min(24rem,calc(100vw-2rem))]",
          )}
        >
          {part === "pages" ? (
            <PageList view={view} onDisplayChange={onDisplayChange} label={t.pagesButton} />
          ) : (
            <FormatControls {...controls} onPicked={() => setOpen(false)} />
          )}
        </PopoverContent>
      </Popover>
    </BarTip>
  );
}

// The screens to move between, as a column of rows: in the pages' panel,
// and down the sidebar on the widest screens.
export function PageList({
  view,
  onDisplayChange,
  label,
  rows = false,
  collapsed = false,
}: {
  view: View;
  onDisplayChange: ViewControlsProps["onDisplayChange"];
  label: string;
  // Down the sidebar: quieter, tighter rows.
  rows?: boolean;
  // In the folded sidebar: the icons alone, each named on hover.
  collapsed?: boolean;
}) {
  const { t } = useI18n();
  return (
    <ToggleGroup
      aria-label={label}
      value={[view]}
      // Pressing the current choice again would leave none; ignore it.
      onValueChange={(next: View[]) => next[0] && onDisplayChange(next[0])}
      orientation="vertical"
      className="flex flex-col gap-0.5"
    >
      {VIEWS.map(({ value, label, icon: Icon }) => (
        <RowTip key={value} label={t[label]} show={collapsed}>
          <Toggle
            value={value}
            className={
              rows
                ? SIDEBAR_ROW
                : cn(PILL_CLASS, "min-h-10 justify-start gap-3 rounded-item px-3 text-xs")
            }
          >
            <Icon className="size-4 shrink-0" style={toneOf(Icon)} />
            <span className={rows ? SIDEBAR_LABEL : undefined}>{t[label]}</span>
          </Toggle>
        </RowTip>
      ))}
    </ToggleGroup>
  );
}

// What only this screen offers: its layout, how works are drawn, their
// order and filters, and picking several; in View's panel, and down the
// sidebar on the widest screens.
export function FormatControls({
  mode,
  onModeChange,
  display,
  onDisplayChange,
  media,
  onMediaChange,
  grouping,
  onVisibleChange,
  onGroupByChange,
  selecting,
  onSelectingChange,
  onPicked,
}: ViewControlsProps & { onPicked?: () => void }) {
  const { t } = useI18n();
  const view = viewOf(display);
  const layouts = layoutsFor(view);
  const [art, setArt] = useNodeArt();
  const [scale, setScale] = usePlacesScale();
  return (
    <>
      {layouts.length > 0 && (
        <Segmented
          label={t.layoutLabel}
          value={display}
          onChange={onDisplayChange}
          options={layouts.map((l) => ({ ...l, label: t[l.label] }))}
        />
      )}
      {view === "places" && (
        <Segmented
          label={t.placesScale}
          value={scale}
          onChange={setScale}
          options={[
            { value: flatOf(scale), label: t.scaleMap, icon: MapIcon },
            { value: "earth", label: t.scaleEarth, icon: Earth },
            { value: "space", label: t.scaleSpace, icon: Orbit },
          ]}
        />
      )}
      {showsArt(view) && (
        <Segmented
          label={t.nodeArt}
          value={art}
          onChange={setArt}
          options={ARTS.map((a) => ({ ...a, label: t[a.label] }))}
        />
      )}
      {isWorksDisplay(display) && (
        <>
          <Segmented
            label={t.orderLabel}
            value={mode}
            onChange={onModeChange}
            options={ordersFor(display).map((o) => ({ ...o, label: t[o.label] }))}
          />
          <SectionLabel>{t.filterSection}</SectionLabel>
          <FilterSection
            media={media}
            onMediaChange={onMediaChange}
            grouping={grouping}
            onVisibleChange={onVisibleChange}
            onGroupByChange={onGroupByChange}
          />
        </>
      )}
      {picksWorks(display) && (
        // Picking several to mark at once, from the list or tiles.
        <button
          type="button"
          onClick={() => {
            onSelectingChange(!selecting);
            onPicked?.();
          }}
          aria-pressed={selecting}
          className={cn(PILL_CLASS, "justify-start rounded-item bg-tint/5 hover:bg-tint/10")}
        >
          <CheckCheck className="size-4" aria-hidden />
          {selecting ? t.selectStop : t.selectWorks}
        </button>
      )}
    </>
  );
}

// On the widest screens, what only this screen offers stands in a bar along
// the top of the screen, its choices named: the layout, how works are
// drawn, their order, the filters (opening under it) and picking several.
export function ViewBar({
  mode,
  onModeChange,
  display,
  onDisplayChange,
  media,
  onMediaChange,
  grouping,
  onVisibleChange,
  onGroupByChange,
  selecting,
  onSelectingChange,
}: ViewControlsProps) {
  const { t } = useI18n();
  const view = viewOf(display);
  const layouts = layoutsFor(view);
  const [art, setArt] = useNodeArt();
  const [scale, setScale] = usePlacesScale();
  const filtered = isFiltered(media, grouping);
  const rule = <span aria-hidden className="h-5 w-px shrink-0 bg-border/60" />;
  return (
    <div
      role="toolbar"
      aria-label={t.viewButton}
      className="flex items-center gap-1 rounded-full hud-glass p-1"
    >
      {/* The same tool as View's button on narrower screens. */}
      <SlidersHorizontal className="ml-2 size-4 shrink-0 text-muted-foreground" aria-hidden />
      {layouts.length > 0 && (
        <Segmented
          inline
          labeled
          label={t.layoutLabel}
          value={display}
          onChange={onDisplayChange}
          options={layouts.map((l) => ({ ...l, label: t[l.label] }))}
        />
      )}
      {view === "places" && (
        <>
          <Segmented
            inline
            labeled
            label={t.placesScale}
            value={scale}
            onChange={setScale}
            options={[
              { value: flatOf(scale), label: t.scaleMap, icon: MapIcon },
              { value: "earth", label: t.scaleEarth, icon: Earth },
              { value: "space", label: t.scaleSpace, icon: Orbit },
            ]}
          />
          {rule}
        </>
      )}
      {showsArt(view) && (
        <>
          {layouts.length > 0 && rule}
          <Segmented
            inline
            labeled
            label={t.nodeArt}
            value={art}
            onChange={setArt}
            options={ARTS.map((a) => ({ ...a, label: t[a.label] }))}
          />
        </>
      )}
      {isWorksDisplay(display) && (
        <>
          {rule}
          <Segmented
            inline
            labeled
            label={t.orderLabel}
            value={mode}
            onChange={onModeChange}
            options={ordersFor(display).map((o) => ({ ...o, label: t[o.label] }))}
          />
          {rule}
          <Popover>
            <PopoverTrigger
              aria-label={filtered ? `${t.filterSection} (${t.filtered})` : t.filterSection}
              className={cn(PILL_CLASS, "relative bg-well")}
            >
              <ListFilter className="size-4" aria-hidden />
              {t.filterSection}
              {filtered && <FilterDot />}
            </PopoverTrigger>
            <PopoverContent
              side="bottom"
              align="start"
              sideOffset={12}
              className="flex max-h-[min(80dvh,40rem)] w-[min(24rem,calc(100vw-2rem))] flex-col gap-3 overflow-y-auto overscroll-contain"
            >
              <FilterSection
                media={media}
                onMediaChange={onMediaChange}
                grouping={grouping}
                onVisibleChange={onVisibleChange}
                onGroupByChange={onGroupByChange}
              />
            </PopoverContent>
          </Popover>
        </>
      )}
      {picksWorks(display) && (
        <button
          type="button"
          onClick={() => onSelectingChange(!selecting)}
          aria-pressed={selecting}
          className={cn(PILL_CLASS, "bg-well")}
        >
          <CheckCheck className="size-4" aria-hidden />
          {selecting ? t.selectStop : t.selectWorks}
        </button>
      )}
    </div>
  );
}
