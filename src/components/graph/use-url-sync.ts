import { useEffect } from "react";

import { useI18n } from "@/lib/i18n";
import { usePlacesScale } from "@/lib/places-scale";
import {
  DEFAULT_URL_STATE,
  PAGE_OF,
  pageOf,
  serializeUrlState,
  type Display,
  type UrlState,
} from "@/lib/url-state";

import { PAGES, screenTitle } from "../../../page-meta";

// Mirrors the view into the address so any state can be shared as a link:
// the path is the viewer's language and the screen (`/ja/works`), so a
// copied address unfurls in that language and names where it opens (see
// page-meta.ts); the query holds the rest. Moving to another screen is a
// step in the history, so Back returns to the screen before (Graph follows
// it); everything else on a screen (a selection, the order, the filters, the
// layout) replaces the address, so Back doesn't step through every click.
// Home is the
// language alone, named in the query (`view=home`) only when something
// else rides along, as a bare link with a query once opened on the works.
export function useUrlSync({
  mode,
  selectedId,
  groupBy,
  visibleGroups,
  media,
  display,
  listFocus,
}: Omit<UrlState, "display"> & { display: Display }) {
  const { locale } = useI18n();
  const [scale] = usePlacesScale();
  useEffect(() => {
    // The works' order and filters bear only on the map and the list; other
    // screens leave them out of the address (they're kept for the works).
    const works = display === "map" || display === "list" || display === "tiles";
    const state = {
      ...(works ? { mode, groupBy, visibleGroups, media } : DEFAULT_URL_STATE),
      selectedId,
      listFocus,
    };
    const params = new URLSearchParams(serializeUrlState({ ...state, display: null }));
    if (works) params.set("layout", display);
    if (display === "character-tiles") params.set("layout", "tiles");
    if (display === "character-list") params.set("layout", "list");
    if (display === "places" && scale !== "earth") params.set("scale", scale);
    if (display === "home" && params.size > 0) params.set("view", "home");
    const page = PAGE_OF[display];
    const search = params.size > 0 ? `?${params}` : "";
    const url = `/${locale}${page ? `/${page}` : ""}${search}${window.location.hash}`;
    // Back has already set the address to the screen it returns to, so it
    // isn't stepped again.
    if ((pageOf(window.location.pathname) ?? "") === page) {
      window.history.replaceState(window.history.state, "", url);
    } else {
      window.history.pushState(null, "", url);
    }
    // The tab names the screen as the address does, as the built page for
    // that address would.
    document.title = page ? screenTitle(locale, page) : PAGES[locale].title;
  }, [mode, selectedId, groupBy, visibleGroups, media, display, listFocus, locale, scale]);
}
