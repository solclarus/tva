import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { GroupBy, Grouping } from "@/lib/graph/groups";
import type { ViewMode } from "@/lib/graph/layout";
import type { MediaFilter } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { openOverlay, useOverlay } from "@/lib/overlay";
import type { Display } from "@/lib/url-state";
import { useWide, useWider } from "@/lib/use-wide";

import { AboutDialog } from "./about-dialog";
import { Brand } from "./brand";
import { CommandPalette } from "./command-palette";
import { BarTip, FabBar, type TipSide } from "./fab";
import { SettingsMenu } from "./settings-menu";
import { ViewMenu } from "./view-menu";
import { ViewToolbar } from "./view-toolbar";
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
  onPhasesChange: (phases: ReadonlySet<number>) => void;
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
  onPhasesChange,
  onGroupByChange,
  selecting,
  onSelectingChange,
}: Props) {
  const { t } = useI18n();
  const [aboutOpen, setAboutOpen] = useOverlay("about");
  const wide = useWide();
  const wider = useWider();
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
    onPhasesChange,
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
      onAbout={() => setAboutOpen(true)}
      onProgressOpen={onProgressOpen}
      onRouteOpen={onRouteOpen}
      side={wide ? "left" : "top"}
      tip={tip}
    />
  );
  const about = (
    <>
      <AboutDialog open={aboutOpen} onOpenChange={setAboutOpen} />
      <CommandPalette
        selectedId={selectedId}
        display={display}
        onDisplayChange={onDisplayChange}
        mode={mode}
        onModeChange={onModeChange}
        onProgressOpen={onProgressOpen}
        onRouteOpen={onRouteOpen}
        onCharacterOpen={onCharacterOpen}
        onAbout={() => setAboutOpen(true)}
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
      onPhasesChange,
      onGroupByChange,
      selecting,
      onSelectingChange,
    };
    return (
      <div
        data-slot="command-bar"
        className="pointer-events-none fixed inset-x-4 top-4 z-40 flex items-start justify-between gap-3"
      >
        <FabBar from="top" className="pointer-events-auto">
          <button
            type="button"
            onClick={() => onDisplayChange("home")}
            aria-label={t.brandHome}
            aria-current={display === "home" ? "page" : undefined}
            className="mr-1 rounded-full py-0.5 pr-3 pl-1 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
          >
            <Brand />
          </button>
          <span aria-hidden className="h-5 w-px bg-border/60" />
          <ViewToolbar part="pages" {...toolbarProps} />
        </FabBar>
        <div className="flex items-start gap-4">
          {/* What only this screen offers, in a bar like the pages' one,
              clear of the search and the menu. */}
          {formatShown && (
            <FabBar from="top" className="pointer-events-auto">
              <ViewToolbar part="format" {...toolbarProps} />
            </FabBar>
          )}
          {/* Search and the menu stand bare, without a bar of their own. */}
          <div className="pointer-events-auto flex items-center gap-1 pt-2">
            {search}
            {menu}
          </div>
        </div>
        {about}
      </div>
    );
  }
  if (wide) {
    return (
      <div
        data-slot="command-bar"
        className="pointer-events-none fixed top-4 right-4 z-40 flex flex-col items-end"
      >
        <FabBar from="top" className="pointer-events-auto flex-col gap-2 px-1.5 py-3">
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
      <FabBar from="bottom" className="gap-2 px-3 py-1.5">
        {search}
        {pages}
        {format}
        {menu}
      </FabBar>
      {about}
    </div>
  );
}
