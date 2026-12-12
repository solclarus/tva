import { CHARACTER_BY_ID } from "@/data/characters";
import { ROUTES } from "@/data/routes";
import { EARTH_META, MEDIA, mediumOf, type EarthId, type Medium } from "@/data/works";
import {
  DEFAULT_VISIBLE_GROUPS,
  GROUPS,
  groupKeyOf,
  isGroupKey,
  listPhaseOf,
  PHASES,
  type GroupBy,
} from "@/lib/graph/groups";
import type { ViewMode } from "@/lib/graph/layout";
import { WORK_BY_ID, type MediaFilter } from "@/lib/graph/relations";

// Everything a shared link restores. Zoom and pan are left out: they depend
// on the viewer's screen.
export interface UrlState {
  mode: ViewMode;
  selectedId: string | null;
  groupBy: GroupBy;
  visibleGroups: Set<string>;
  // The MCU phases shown (`phase=1,2,3`); unset, every one.
  phases?: ReadonlySet<number>;
  media: MediaFilter;
  // Which screen; null leaves it to the link: the home dashboard for the
  // bare address, else the device's (a list on phones, the map elsewhere).
  display: Display | null;
  // The list narrowed to one work's watch-first path or a route.
  listFocus: ListFocus | null;
}

export type ListFocus =
  | { kind: "before"; id: string }
  | { kind: "route"; id: string }
  | { kind: "character"; id: string }
  | { kind: "earth"; id: EarthId };

export type Display =
  | "home"
  | "map"
  | "list"
  | "tiles"
  | "characters"
  | "character-tiles"
  | "character-list"
  | "places"
  | "help"
  | "about"
  | "settings";
const DISPLAYS: readonly Display[] = [
  "home",
  "map",
  "list",
  "tiles",
  "characters",
  "character-tiles",
  "character-list",
  "places",
  "help",
  "about",
  "settings",
];

const GROUP_BYS: readonly GroupBy[] = ["franchise", "earth"];
const VIEW_MODES: readonly ViewMode[] = ["recommended", "release", "chronology"];

export const DEFAULT_URL_STATE: UrlState = {
  mode: "recommended",
  selectedId: null,
  groupBy: "franchise",
  visibleGroups: new Set(DEFAULT_VISIBLE_GROUPS.franchise),
  media: MEDIA,
  display: null,
  listFocus: null,
};

// `list=before:thor-ragnarok`, `list=route:fox-x-men`,
// `list=character:tony-stark`, or `list=earth:96283` (an Earth's people).
function parseListFocus(value: string | null): ListFocus | null {
  const [kind, id] = (value ?? "").split(":");
  if (kind === "before" && id && WORK_BY_ID.has(id)) return { kind, id };
  if (kind === "route" && id && ROUTES.some((r) => r.id === id)) return { kind, id };
  if (kind === "character" && id && CHARACTER_BY_ID.has(id)) return { kind, id };
  if (kind === "earth" && id && id in EARTH_META) return { kind, id: id as EarthId };
  return null;
}

// `media=movie,animation`; the older `movies` and `all` still open.
function parseMedia(value: string | null): MediaFilter {
  if (value === "movies") return ["movie"];
  const listed = new Set((value ?? "").split(","));
  const media = MEDIA.filter((medium) => listed.has(medium));
  return media.length > 0 ? media : DEFAULT_URL_STATE.media;
}

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

// Unknown or malformed values fall back to the defaults, so a stale link
// still opens.
// Each screen's path under the language: home is the language alone, the
// map and the list share the works' page (`layout` says which).
export type Page =
  | ""
  | "works"
  | "characters"
  | "places"
  | "watching"
  | "help"
  | "about"
  | "settings";
export const PAGE_OF: Record<Display, Page> = {
  home: "",
  map: "works",
  list: "works",
  tiles: "works",
  characters: "characters",
  "character-tiles": "characters",
  "character-list": "characters",
  places: "places",
  help: "help",
  about: "about",
  settings: "settings",
};
const PAGES: Page[] = ["works", "characters", "places", "watching", "help", "about", "settings"];

// The screen a path names (`/ja/works`, `/en/places.html`), if any.
export function pageOf(pathname: string): Page | null {
  const match = /^\/(?:ja|en)\/([a-z]+)(?:\.html)?\/?$/.exec(pathname);
  return match && (PAGES as string[]).includes(match[1]) ? (match[1] as Page) : null;
}

export function parseUrlState(search: string, pathname = "/"): UrlState {
  const params = new URLSearchParams(search);
  const page = pageOf(pathname);
  const listFocus = parseListFocus(params.get("list"));
  // An open watch-first list is its work's card, even without `work`.
  const work = params.get("work") ?? (listFocus?.kind === "before" ? listFocus.id : null);
  const selected = work ? WORK_BY_ID.get(work) : undefined;

  const groupBy = pick(params.get("group"), GROUP_BYS, DEFAULT_URL_STATE.groupBy);
  const shown = (params.get("show") ?? "").split(",").filter((key) => isGroupKey(groupBy, key));
  const visibleGroups = new Set(shown.length > 0 ? shown : DEFAULT_VISIBLE_GROUPS[groupBy]);
  // A linked work must be on the map.
  if (selected) visibleGroups.add(groupKeyOf(selected, groupBy));
  const listed = (params.get("phase") ?? "").split(",").map(Number);
  const phases = new Set(PHASES.filter((p) => listed.includes(p)));
  const selectedPhase = selected && listPhaseOf(selected);
  if (selectedPhase !== undefined && phases.size > 0) phases.add(selectedPhase);
  const media = withMedium(parseMedia(params.get("media")), selected && mediumOf(selected));

  return {
    mode: pick(params.get("mode"), VIEW_MODES, DEFAULT_URL_STATE.mode),
    selectedId: selected?.id ?? null,
    groupBy,
    visibleGroups,
    phases: phases.size > 0 && phases.size < PHASES.length ? phases : undefined,
    media,
    // The path names the screen; the works' page takes its layout from
    // `layout` (or the device's, without one). Links from before paths name
    // it in `view`. Your watching is home's now: its old path and
    // `list=progress`, from when it was a card, open home.
    display:
      page === "works"
        ? ["map", "list", "tiles"].includes(params.get("layout") ?? "")
          ? (params.get("layout") as Display)
          : null
        : page === "watching"
          ? "home"
          : page === "characters" && params.get("layout") === "tiles"
            ? "character-tiles"
            : page === "characters" && params.get("layout") === "list"
              ? "character-list"
              : page
                ? page
                : params.get("list") === "progress"
                  ? "home"
                  : (DISPLAYS as readonly string[]).includes(params.get("view") ?? "")
                    ? (params.get("view") as Display)
                    : null,
    listFocus,
  };
}

export function withMedium(media: MediaFilter, medium: Medium | undefined): MediaFilter {
  if (!medium || media.includes(medium)) return media;
  return MEDIA.filter((m) => m === medium || media.includes(m));
}

// Defaults are omitted, so the plain URL stays plain.
export function serializeUrlState(state: UrlState): string {
  const params = new URLSearchParams();
  if (state.selectedId) params.set("work", state.selectedId);
  if (state.display) params.set("view", state.display);
  if (state.listFocus) {
    const focus = state.listFocus;
    params.set("list", `${focus.kind}:${focus.id}`);
  }
  if (state.mode !== DEFAULT_URL_STATE.mode) params.set("mode", state.mode);

  if (state.groupBy !== DEFAULT_URL_STATE.groupBy) params.set("group", state.groupBy);
  if (state.media.length < MEDIA.length) params.set("media", state.media.join(","));
  if (state.phases && state.phases.size < PHASES.length) {
    params.set("phase", [...state.phases].sort((a, b) => a - b).join(","));
  }

  const keys = GROUPS[state.groupBy].map((group) => group.key);
  const shown = keys.filter((key) => state.visibleGroups.has(key));
  const defaults = keys.filter((key) => DEFAULT_VISIBLE_GROUPS[state.groupBy].includes(key));
  if (shown.join(",") !== defaults.join(",")) params.set("show", shown.join(","));

  const query = params.toString();
  return query ? `?${query}` : "";
}
