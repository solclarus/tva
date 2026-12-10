import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { CheckCheck, ListFilter } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useI18n } from "@/lib/i18n";
import { useNodeArt } from "@/lib/node-art";
import { useOverlay } from "@/lib/overlay";
import { cn } from "@/lib/utils";

import { BarTip, SIDEBAR_ROW, type TipSide } from "./fab";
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
  onPhasesChange,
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
    onPhasesChange,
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
          <shown.icon className="size-4" />
          {part === "format" && filtered && <FilterDot />}
        </PopoverTrigger>
        <PopoverContent
          side={side}
          align={side === "top" ? "center" : "start"}
          sideOffset={14}
          className={cn(
            "flex max-h-[min(80dvh,42rem)] flex-col gap-3 overflow-y-auto overscroll-contain",
            // The pages stand in a column of their own, a narrow panel.
            part === "pages" ? "w-48 p-1.5" : "w-[min(24rem,calc(100vw-2rem))]",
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
}: {
  view: View;
  onDisplayChange: ViewControlsProps["onDisplayChange"];
  label: string;
  // Down the sidebar: quieter, tighter rows.
  rows?: boolean;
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
        <Toggle
          key={value}
          value={value}
          className={
            rows
              ? SIDEBAR_ROW
              : cn(PILL_CLASS, "min-h-10 justify-start gap-2.5 rounded-item px-3 text-sm")
          }
        >
          <Icon className="size-4" style={toneOf(Icon)} />
          {t[label]}
        </Toggle>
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
  onPhasesChange,
  onGroupByChange,
  selecting,
  onSelectingChange,
  onPicked,
  inSidebar = false,
}: ViewControlsProps & {
  onPicked?: () => void;
  // Down the sidebar: the filters open beside it rather than stand in it.
  inSidebar?: boolean;
}) {
  const { t } = useI18n();
  const view = viewOf(display);
  const layouts = layoutsFor(view);
  const [art, setArt] = useNodeArt();
  // Down the sidebar each choice is a row, as the screens above are.
  const Choice = inSidebar ? SidebarChoices : Segmented;
  return (
    <>
      {layouts.length > 0 && (
        <Choice
          label={t.layoutLabel}
          value={display}
          onChange={onDisplayChange}
          options={layouts.map((l) => ({ ...l, label: t[l.label] }))}
        />
      )}
      {showsArt(view) && (
        <Choice
          label={t.nodeArt}
          value={art}
          onChange={setArt}
          options={ARTS.map((a) => ({ ...a, label: t[a.label] }))}
        />
      )}
      {isWorksDisplay(display) && (
        <>
          <Choice
            label={t.orderLabel}
            value={mode}
            onChange={onModeChange}
            options={ordersFor(display).map((o) => ({ ...o, label: t[o.label] }))}
          />
          {inSidebar ? (
            <Popover>
              <PopoverTrigger
                aria-label={
                  isFiltered(media, grouping)
                    ? `${t.filterSection} (${t.filtered})`
                    : t.filterSection
                }
                className={cn(SIDEBAR_ROW, "relative")}
              >
                <ListFilter className="size-4" aria-hidden />
                {t.filterSection}
                {isFiltered(media, grouping) && <FilterDot />}
              </PopoverTrigger>
              <PopoverContent
                side="right"
                align="start"
                sideOffset={14}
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
          ) : (
            <>
              <SectionLabel>{t.filterSection}</SectionLabel>
              <FilterSection
                media={media}
                onMediaChange={onMediaChange}
                grouping={grouping}
                onVisibleChange={onVisibleChange}
                onPhasesChange={onPhasesChange}
                onGroupByChange={onGroupByChange}
              />
            </>
          )}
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
          className={
            inSidebar
              ? SIDEBAR_ROW
              : cn(PILL_CLASS, "justify-start rounded-item bg-tint/5 hover:bg-tint/10")
          }
        >
          <CheckCheck className="size-3.5" aria-hidden />
          {selecting ? t.selectStop : t.selectWorks}
        </button>
      )}
    </>
  );
}

// A choice down the sidebar: its name, then each option a row with its icon,
// the chosen one lit, as the screens' rows above.
function SidebarChoices<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; icon?: typeof CheckCheck }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <SectionLabel>{label}</SectionLabel>
      <ToggleGroup
        aria-label={label}
        value={[value]}
        // Pressing the current choice again would leave none; ignore it.
        onValueChange={(next: T[]) => next[0] && onChange(next[0])}
        orientation="vertical"
        className="flex flex-col gap-0.5"
      >
        {options.map(({ value: option, label: optionLabel, icon: Icon }) => (
          <Toggle key={option} value={option} className={SIDEBAR_ROW}>
            {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
            {optionLabel}
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  );
}
