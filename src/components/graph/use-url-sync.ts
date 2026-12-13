import { useEffect } from "react";

import { useI18n } from "@/lib/i18n";
import {
  DEFAULT_URL_STATE,
  PAGE_OF,
  serializeUrlState,
  type Display,
  type UrlState,
} from "@/lib/url-state";

import { PAGES, screenTitle } from "../../../page-meta";

// Mirrors the view into the address so any state can be shared as a link:
// the path is the viewer's language and the screen (`/ja/works`), so a
// copied address unfurls in that language and names where it opens (see
// page-meta.ts); the query holds the rest. replaceState, not pushState:
// Back should leave the app, not step through every click. Home is the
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
    if (display === "home" && params.size > 0) params.set("view", "home");
    const page = PAGE_OF[display];
    const search = params.size > 0 ? `?${params}` : "";
    window.history.replaceState(
      window.history.state,
      "",
      `/${locale}${page ? `/${page}` : ""}${search}${window.location.hash}`,
    );
    // The tab names the screen as the address does, as the built page for
    // that address would.
    document.title = page ? screenTitle(locale, page) : PAGES[locale].title;
  }, [mode, selectedId, groupBy, visibleGroups, media, display, listFocus, locale]);
}
