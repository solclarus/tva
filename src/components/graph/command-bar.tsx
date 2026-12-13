import { PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { useLayoutEffect } from "react";

import { Button } from "@/components/ui/button";
import type { GroupBy, Grouping } from "@/lib/graph/groups";
import type { ViewMode } from "@/lib/graph/layout";
import type { MediaFilter } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { openOverlay } from "@/lib/overlay";
import { useSidebarCollapsed } from "@/lib/sidebar";
import type { Display } from "@/lib/url-state";
import { useWide, useWider } from "@/lib/use-wide";
import { cn } from "@/lib/utils";

import { Brand } from "./brand";
import { CommandPalette } from "./command-palette";
import { BarTip, FabBar, RowTip, SIDEBAR_LABEL, SIDEBAR_ROW, type TipSide } from "./fab";
import { SettingsMenu } from "./settings-menu";
import { PageList, ViewBar, ViewMenu } from "./view-menu";
import { layoutsFor, showsArt, viewOf, type DisplayTarget } from "./views";

interface Props {
  selectedId: string | null;
  display: Display;
  onDisplayChange: (display: DisplayTarget) => void;
  onProgressOpen: () => void;
  onRouteOpen: (id: string) => void;
  onCharacterOpen: (id: string) => void;
  onSearchSelect: (id: string) => void;
  mode: ViewMode;
  onModeChange: (mode: ViewMode) => void;
  media: MediaFilter;
  onMediaChange: (media: MediaFilter) => void;
  grouping: Grouping;
  onVisibleGroupsChange: (visible: Set<string>) => void;
  onGroupByChange: (by: GroupBy) => void;
  selecting: boolean;
  onSelectingChange: (on: boolean) => void;
}

export function CommandBar({
  selectedId,
  display,
  onDisplayChange,
  onProgressOpen,
  onRouteOpen,
  onCharacterOpen,
  onSearchSelect,
  mode,
  onModeChange,
  media,
  onMediaChange,
  grouping,
  onVisibleGroupsChange,
  onGroupByChange,
  selecting,
  onSelectingChange,
}: Props) {
  const { t } = useI18n();
  const wide = useWide();
  const wider = useWider();
  // The sidebar's width is the page's (`--rail`): what stands beside it
  // moves over as it folds. Set before paint, so a folded sidebar opens so.
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  useLayoutEffect(() => {
    if (collapsed) document.documentElement.dataset.rail = "collapsed";
    else delete document.documentElement.dataset.rail;
  }, [collapsed]);
  const tip: TipSide = wider ? "bottom" : wide ? "left" : "top";
  const search = (
    <BarTip label={t.search} side={tip}>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t.search}
        onClick={() => openOverlay("palette")}
      >
        <Search className="size-4" />
      </Button>
    </BarTip>
  );
  const viewProps = {
    mode,
    onModeChange,
    display,
    onDisplayChange,
    media,
    onMediaChange,
    grouping,
    onVisibleChange: onVisibleGroupsChange,
    onGroupByChange,
    selecting,
    onSelectingChange,
    side: wide ? ("left" as const) : ("top" as const),
    tip,
  };
  // Moving between screens and laying the works out are two buttons; the
  // second only where there's something to lay out.
  const pages = <ViewMenu {...viewProps} part="pages" />;
  const format = <ViewMenu {...viewProps} part="format" />;
  const formatShown = layoutsFor(viewOf(display)).length > 0 || showsArt(viewOf(display));
  const menu = (
    <SettingsMenu
      current={display}
      onOpen={onDisplayChange}
      side={wide ? "left" : "top"}
      tip={tip}
    />
  );
  const about = (
    <>
      <CommandPalette
        selectedId={selectedId}
        onProgressOpen={onProgressOpen}
        display={display}
        onDisplayChange={onDisplayChange}
        mode={mode}
        onModeChange={onModeChange}
        onRouteOpen={onRouteOpen}
        onCharacterOpen={onCharacterOpen}
        onAbout={() => onDisplayChange("about")}
        onSearchSelect={onSearchSelect}
      />
    </>
  );

  if (wider) {
    const toolbarProps = {
      mode,
      onModeChange,
      display,
      onDisplayChange,
      media,
      onMediaChange,
      grouping,
      onVisibleChange: onVisibleGroupsChange,
      onGroupByChange,
      selecting,
      onSelectingChange,
    };
    // On the widest screens, a sidebar fixed down the left, as in an issue
    // tracker: the name (home), search, the screens, and the menu at the
    // foot. The views stand beside it, what only each offers in a bar along
    // its top.
    const fold = collapsed ? t.expandSidebar : t.collapseSidebar;
    const FoldIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
    const foldButton = (
      <BarTip label={fold} side={collapsed ? "right" : "bottom"}>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={fold}
          aria-expanded={!collapsed}
          className="flex size-8 items-center justify-center rounded-item text-muted-foreground transition-colors hover:bg-tint/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
        >
          <FoldIcon className="size-4" aria-hidden />
        </button>
      </BarTip>
    );
    return (
      <>
        <aside
          data-slot="command-bar"
          data-collapsed={collapsed ? "" : undefined}
          aria-label={t.sidebar}
          // Over the bar beside it, so a folded row's name shows across it.
          className="group/rail fixed inset-y-0 left-0 z-41 flex w-(--rail) flex-col border-r border-tint/10 bg-background/85 backdrop-blur-xl"
        >
          {/* The name (home) and, at the very top, the button that folds
            the sidebar down to its icons and back: beside the name, or
            above the mark once folded. */}
          <div
            className={cn(
              "flex shrink-0 items-center",
              collapsed ? "flex-col gap-2 py-3" : "h-14 justify-between pr-3 pl-4",
            )}
          >
            {collapsed && foldButton}
            <button
              type="button"
              onClick={() => onDisplayChange("home")}
              aria-label={t.brandHome}
              aria-current={display === "home" ? "page" : undefined}
              className={cn(
                "rounded-item px-1 py-0.5 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none",
                !collapsed && "-ml-1",
              )}
            >
              <Brand markOnly={collapsed} />
            </button>
            {!collapsed && foldButton}
          </div>
          <div className="flex shrink-0 flex-col gap-3 px-3">
            <RowTip label={t.search} show={collapsed}>
              <button
                type="button"
                onClick={() => openOverlay("palette")}
                className={cn(SIDEBAR_ROW, "border border-tint/10 bg-tint/4")}
              >
                <Search className="size-4 shrink-0" aria-hidden />
                <span className={cn("flex-1 text-left", SIDEBAR_LABEL)}>{t.search}</span>
                <kbd
                  aria-hidden
                  className="rounded-item border border-tint/15 px-1 font-mono text-xs text-muted-foreground group-data-collapsed/rail:hidden"
                >
                  /
                </kbd>
              </button>
            </RowTip>
            <PageList
              view={viewOf(display)}
              onDisplayChange={onDisplayChange}
              label={t.displayLabel}
              rows
              collapsed={collapsed}
            />
          </div>
          <div className="mt-auto shrink-0 p-3 pt-4">
            <SettingsMenu
              current={display}
              onOpen={onDisplayChange}
              side="left"
              tip="bottom"
              row
              collapsed={collapsed}
            />
          </div>
          {about}
        </aside>
        {/* What only this screen offers, along the top of the screen beside
          the sidebar. */}
        {formatShown && (
          <div
            data-slot="command-bar"
            className="pointer-events-none fixed top-4 right-4 left-[calc(var(--rail)+1rem)] z-40 flex"
          >
            <div className="pointer-events-auto">
              <ViewBar {...toolbarProps} />
            </div>
          </div>
        )}
      </>
    );
  }
  if (wide) {
    return (
      <div
        data-slot="command-bar"
        className="pointer-events-none fixed top-4 right-4 z-40 flex flex-col items-end"
      >
        <FabBar from="top" className="pointer-events-auto flex-col gap-2 px-2 py-3">
          {search}
          {pages}
          {formatShown && format}
          {menu}
        </FabBar>
        {about}
      </div>
    );
  }
  return (
    <div
      data-slot="command-bar"
      className="fixed inset-x-4 bottom-4 z-40 flex justify-center sm:bottom-6"
    >
      <FabBar from="bottom" className="gap-2 px-3 py-2">
        {search}
        {pages}
        {format}
        {menu}
      </FabBar>
      {about}
    </div>
  );
}
