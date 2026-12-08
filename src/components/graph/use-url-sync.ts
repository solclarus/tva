import { useEffect } from "react";

import { useI18n } from "@/lib/i18n";
import { serializeUrlState, type Display, type UrlState } from "@/lib/url-state";

// Mirrors the view into the query string so any state can be shared as a
// link. replaceState, not pushState: Back should leave the app, not step
// through every click. Home is the bare address; every other screen is
// named. (A link without one, from before, still opens on the device's
// own screen.) The path is the viewer's language, `/ja` or `/en`, so a
// copied address unfurls in it (see page-meta.ts).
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
    const state = { mode, selectedId, groupBy, visibleGroups, media, listFocus };
    // Home is the bare address; every other screen is named, so a link
    // says where it opens. Home is named too whenever anything else rides
    // along, or the link would read as the device's own screen.
    let search = serializeUrlState({ ...state, display: display === "home" ? null : display });
    if (display === "home" && search !== "") search = serializeUrlState({ ...state, display });
    window.history.replaceState(
      window.history.state,
      "",
      new URL(`./${locale}${search}${window.location.hash}`, document.baseURI),
    );
  }, [mode, selectedId, groupBy, visibleGroups, media, display, listFocus, locale]);
}
