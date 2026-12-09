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
import { barButtonClass, FabBar, type BarLabel } from "./fab";
import { SettingsMenu } from "./settings-menu";
import { ViewMenu } from "./view-menu";
import { ViewToolbar } from "./view-toolbar";
import { layoutsFor, viewOf, type DisplayTarget } from "./views";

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
}: Props) {
  const { t } = useI18n();
  const [aboutOpen, setAboutOpen] = useOverlay("about");
  const wide = useWide();
  const wider = useWider();
  const label: BarLabel = wider ? "inline" : "stack";
  const search = (
    <Button
      variant="ghost"
      size="icon"
      className={barButtonClass(label)}
      aria-label={t.search}
      title={`${t.search} (/)`}
      onClick={() => openOverlay("palette")}
    >
      <Search className="size-4" />
      <span aria-hidden>{t.search}</span>
      {wider && (
        <kbd
          aria-hidden
          className="rounded border border-tint/15 px-1 font-mono text-[10px] text-muted-foreground"
        >
          /
        </kbd>
      )}
    </Button>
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
    side: wide ? ("left" as const) : ("top" as const),
    label,
  };
  // Moving between screens and laying the works out are two buttons; the
  // second only where there's something to lay out.
  const pages = <ViewMenu {...viewProps} part="pages" />;
  const format = <ViewMenu {...viewProps} part="format" />;
  const formatShown = layoutsFor(viewOf(display)).length > 0;
  const menu = (
    <SettingsMenu
      onAbout={() => setAboutOpen(true)}
      onProgressOpen={onProgressOpen}
      onRouteOpen={onRouteOpen}
      side={wide ? "left" : "top"}
      label={label}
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
    return (
      <div className="pointer-events-none fixed inset-x-4 top-4 z-40 flex items-start justify-between gap-3">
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
          <ViewToolbar
            mode={mode}
            onModeChange={onModeChange}
            display={display}
            onDisplayChange={onDisplayChange}
            media={media}
            onMediaChange={onMediaChange}
            grouping={grouping}
            onVisibleChange={onVisibleGroupsChange}
            onPhasesChange={onPhasesChange}
            onGroupByChange={onGroupByChange}
          />
        </FabBar>
        {/* Search and the menu stand bare, without a bar of their own. */}
        <div className="pointer-events-auto flex items-center gap-1 pt-2">
          {search}
          {menu}
        </div>
        {about}
      </div>
    );
  }
  if (wide) {
    return (
      <div className="pointer-events-none fixed top-4 right-4 z-40 flex flex-col items-end gap-3">
        <FabBar from="top" className="pointer-events-auto">
          {search}
        </FabBar>
        <FabBar from="top" className="pointer-events-auto">
          {pages}
        </FabBar>
        {formatShown && (
          <FabBar from="top" className="pointer-events-auto">
            {format}
          </FabBar>
        )}
        <FabBar from="top" className="pointer-events-auto">
          {menu}
        </FabBar>
        {about}
      </div>
    );
  }
  return (
    <div className="fixed inset-x-4 bottom-4 z-40 flex justify-center sm:bottom-6">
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
