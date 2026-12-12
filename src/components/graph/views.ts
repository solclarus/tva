import {
  CalendarDays,
  Earth,
  Gauge,
  GitFork,
  Grid2x2,
  History,
  Image,
  LayoutGrid,
  List,
  Map,
  Route,
  Type,
  Users,
} from "lucide-react";

import { MEDIA } from "@/data/works";
import { DEFAULT_VISIBLE_GROUPS, type GroupBy, type Grouping } from "@/lib/graph/groups";
import type { ViewMode } from "@/lib/graph/layout";
import type { NodeArt } from "@/lib/graph/metrics";
import type { MediaFilter } from "@/lib/graph/relations";
import type { MessageKey } from "@/lib/i18n";
import type { Display } from "@/lib/url-state";

// The view controls' model, rendered by the View panel, the top bar and the
// palette alike.

export type View =
  | "home"
  | "works"
  | "characters"
  | "places"
  // The app's own pages, from the menu.
  | "help"
  | "about"
  | "settings";
export type WorksDisplay = Extract<Display, "map" | "list" | "tiles">;

interface Choice<T> {
  value: T;
  label: MessageKey;
  icon: typeof Route;
}

export const VIEWS: Choice<View>[] = [
  { value: "home", label: "displayHome", icon: Gauge },
  { value: "works", label: "displayWorks", icon: LayoutGrid },
  { value: "characters", label: "displayCharacters", icon: Users },
  { value: "places", label: "displayPlaces", icon: Earth },
];

// The characters' layouts, in the works' order: their Earths' diagram, a
// list, or tiles.
export type CharactersDisplay = Extract<
  Display,
  "characters" | "character-tiles" | "character-list"
>;
export const CHARACTER_LAYOUTS: Choice<CharactersDisplay>[] = [
  { value: "characters", label: "displayMap", icon: Map },
  { value: "character-list", label: "displayList", icon: List },
  { value: "character-tiles", label: "displayTiles", icon: Grid2x2 },
];

// The layouts a view offers (none, for one laid out a single way).
export function layoutsFor(view: View): Choice<Display>[] {
  return view === "works" ? LAYOUTS : view === "characters" ? CHARACTER_LAYOUTS : [];
}

export const LAYOUTS: Choice<WorksDisplay>[] = [
  { value: "map", label: "displayMap", icon: Map },
  { value: "list", label: "displayList", icon: List },
  { value: "tiles", label: "displayTiles", icon: Grid2x2 },
];

// The works' order: on the map, recommended draws how they connect and the
// other two lay them on a calendar; the list reads the same orders down.
export const ORDERS: Choice<ViewMode>[] = [
  { value: "recommended", label: "modeRecommended", icon: Route },
  { value: "release", label: "modeRelease", icon: CalendarDays },
  { value: "chronology", label: "modeChronology", icon: History },
];

// The orders as named where they show: the map's first isn't an order but
// how the works connect, so it's called that there.
export const ordersFor = (display: Display): Choice<ViewMode>[] =>
  display === "map"
    ? ORDERS.map((o) =>
        o.value === "recommended" ? { ...o, label: "modeConnections", icon: GitFork } : o,
      )
    : ORDERS;

export const ARTS: Choice<NodeArt>[] = [
  { value: "poster", label: "artPoster", icon: Image },
  { value: "logo", label: "artLogo", icon: Type },
];

// Where works can be picked several at once.
export const picksWorks = (display: Display): boolean => display === "list" || display === "tiles";
// Where works are drawn as pictures (posters or title logos, one choice):
// the works' screens and the places'.
export const showsArt = (view: View): boolean => view === "works" || view === "places";

// Whether a screen offers anything of its own to lay out (the view bar).
export const hasViewBar = (display: Display): boolean =>
  layoutsFor(viewOf(display)).length > 0 || showsArt(viewOf(display));

export const isWorksDisplay = (display: Display): display is WorksDisplay =>
  display === "map" || display === "list" || display === "tiles";

export const viewOf = (display: Display): View =>
  isWorksDisplay(display)
    ? "works"
    : display === "character-tiles" || display === "character-list"
      ? "characters"
      : display;

// Where a switch of view goes: "works" is resolved by the screen to the
// layout last used for them.
export type DisplayTarget = Display | "works";

// The order, how works are drawn and the filters bear only on the works.
export const showsWorks = (view: View) => view === "works";

// Whether a filter hides anything: a kind of work, or a group.
// Measured against how the map opens (every kind of work, the MCU alone),
// so the mark means "changed from the start", not "something's hidden".
export const isFiltered = (media: MediaFilter, grouping: Grouping) => {
  const start = DEFAULT_VISIBLE_GROUPS[grouping.by];
  return (
    media.length < MEDIA.length ||
    grouping.phases !== undefined ||
    grouping.visible.size !== start.length ||
    start.some((key) => !grouping.visible.has(key))
  );
};

export interface ViewControlsProps {
  mode: ViewMode;
  onModeChange: (mode: ViewMode) => void;
  display: Display;
  onDisplayChange: (display: DisplayTarget) => void;
  media: MediaFilter;
  onMediaChange: (media: MediaFilter) => void;
  grouping: Grouping;
  onVisibleChange: (visible: Set<string>) => void;
  onPhasesChange: (phases: ReadonlySet<number>) => void;
  onGroupByChange: (by: GroupBy) => void;
  // Picking several works in the list or tiles, to mark them at once.
  selecting: boolean;
  onSelectingChange: (on: boolean) => void;
}
