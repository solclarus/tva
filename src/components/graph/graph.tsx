import { lazy, Suspense, useDeferredValue, useEffect, useRef, useState } from "react";
import {
  TransformComponent,
  TransformWrapper,
  type ReactZoomPanPinchRef,
} from "react-zoom-pan-pinch";

import { ROUTES } from "@/data/routes";
import { MEDIA, mediumOf, WORKS } from "@/data/works";
import { characterWorks } from "@/lib/characters";
import { unfoldAll } from "@/lib/folded";
import { computeActiveSet, edgesToDraw } from "@/lib/graph/focus";
import {
  groupKeyOf,
  isWorkVisible,
  GROUPS,
  regroup,
  type GroupBy,
  type Grouping,
} from "@/lib/graph/groups";
import {
  canvasSize,
  computeEdgeGeometry,
  computeGroupCards,
  computeLayout,
  computePhaseBands,
  computeSagaBands,
  computeTimelineBackdrop,
  pointToPx,
  type Axis,
  type ViewMode,
} from "@/lib/graph/layout";
import {
  computeEdgeVisibility,
  getRelatedDistances,
  WORK_BY_ID,
  WORK_GRAPHS,
  graphForMedia,
  graphForView,
  type MediaFilter,
} from "@/lib/graph/relations";
import { routeWorks, watchFirst } from "@/lib/graph/watch-order";
import { useI18n } from "@/lib/i18n";
import { motionMs } from "@/lib/motion";
import { setArt, useNodeArt } from "@/lib/node-art";
import { closeOverlays } from "@/lib/overlay";
import { pageOf, parseUrlState, withMedium } from "@/lib/url-state";
import { cn } from "@/lib/utils";

// The globe and its map of the world load only when the places are first
// shown, nothing in their place meanwhile: the globe fades in once drawn.
const PlacesView = lazy(() =>
  import("./places-view").then((module) => ({ default: module.PlacesView })),
);
const CharacterMap = lazy(() =>
  import("./character-map").then((module) => ({ default: module.CharacterMap })),
);
import { AboutPage, HelpPage, SettingsPage } from "./app-pages";
import { CharacterTiles } from "./character-tiles";
import { CommandBar } from "./command-bar";
import { attachDesktopInput, keepInView } from "./desktop-input";
import { DetailPanel } from "./detail-panel";
import { GraphEdges } from "./graph-edges";
import { GraphNode, PosterTooltip, type NodeState } from "./graph-node";
import { GroupHoverChip } from "./group-hover-chip";
import { HomeView } from "./home/home-view";
import { ListView } from "./list-view";
import { MapBackdrop } from "./map-backdrop";
import { MapLegend } from "./map-legend";
import { ScreenLoader } from "./screen-loader";
import { TimelineLabels } from "./timeline-labels";
import { useCard } from "./use-card";
import { DEVICE_DISPLAY, useDisplay } from "./use-display";
import { useHoverFocus } from "./use-hover-focus";
import { useSelectionFit } from "./use-selection-fit";
import { useUrlSync } from "./use-url-sync";
import { hasViewBar, isWorksDisplay, viewOf, type DisplayTarget, type WorksDisplay } from "./views";
import { ZoomFab } from "./zoom-fab";

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 1.5;
const INITIAL_ZOOM = 0.6;
// Fitting a selection never zooms past 100% (70% on a phone), so a work
// with few relatives isn't blown up, nor below 50% (30%), so a work many
// build on stays readable (the fit then keeps the selection in sight rather
// than every relative). A phone fits more of the map at once, since its
// screen holds so few posters.
const FIT_SCALE = { desktop: { min: 0.5, max: 1 }, phone: { min: 0.3, max: 0.7 } };

const AVENGERS_ID = WORKS.find((w) => w.thread === "avengers")?.id;

export function Graph() {
  const { t, groupLabel } = useI18n();
  const [initial] = useState(() => parseUrlState(window.location.search, window.location.pathname));
  const [mode, setMode] = useState<ViewMode>(initial.mode);
  const [liveGrouping, setGrouping] = useState<Grouping>({
    by: initial.groupBy,
    visible: initial.visibleGroups,
  });
  const [liveMedia, setMedia] = useState<MediaFilter>(initial.media);
  // The filters' own controls answer at once (they get the live values);
  // the map and list follow a beat later, as soon as they're laid out again,
  // so a slow device never holds a tap back.
  const grouping = useDeferredValue(liveGrouping);
  const media = useDeferredValue(liveMedia);
  // Home is the language alone, with nothing in the query; a page path
  // (`/ja/works`) or a query opens on the screen it names.
  const [display, setDisplay] = useDisplay(
    initial.display,
    window.location.search === "" && pageOf(window.location.pathname) === null,
  );
  const card = useCard(initial);
  const { selectedId } = card;
  // What to watch first goes by the media filter alone; the map and the
  // list lay out just the works they show.
  const graph = graphForMedia(media);
  const viewGraph = graphForView(media, grouping);
  const [zoomPercent, setZoomPercent] = useState(INITIAL_ZOOM);
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null);

  // React Compiler memoizes these, which keeps `layout` and `canvas` stable
  // for the selection fit.
  const [art] = useNodeArt();
  const layout = computeLayout(mode, grouping, viewGraph, art);
  const nodeSize = layout.metrics.node;
  const canvas = canvasSize(layout);
  const phaseBands = computePhaseBands(mode, layout, grouping);
  const sagaBands = computeSagaBands(layout, phaseBands);
  const groupCards = computeGroupCards(mode, layout, grouping, sagaBands);
  const timeline = computeTimelineBackdrop(layout);

  // Timelines place works by date rather than by what they build on, so
  // relatives there are scattered across the map: a selection lights only
  // itself, and hovering a poster focuses its card instead. The list still
  // marks them.
  const showRelatives = mode === "recommended";

  const focus = useHoverFocus({
    groupCards,
    phaseBands,
    selectedId,
    workHover: showRelatives,
    layoutKey: [mode, grouping.by, ...grouping.visible, "|", ...media].join(","),
    onPin: () => card.select(null),
  });

  // While the card lists works (a watch-first path or a route), those are
  // what light up behind it.
  const current = card.current;
  const listed =
    current?.kind === "route"
      ? routeWorks(
          ROUTES.find((r) => r.id === current.id)!,
          WORK_GRAPHS.all,
        )
      : current?.kind === "character"
        ? characterWorks(current.id).map((a) => a.work)
        : current?.kind === "work" && current.panel === "before"
          ? watchFirst(current.id, graph).map((step) => step.work)
          : null;
  // The selection, else a hovered poster: hovering previews what selecting
  // would light.
  const focusId = selectedId ?? (listed ? null : focus.focusedWorkId);
  // The map ties it to the works just before and after it; the whole chain
  // lit up at once was too much to read. The list, a watch order, marks the
  // whole chain.
  const distances = focusId
    ? getRelatedDistances(focusId, display === "map" ? "immediate" : "chain", viewGraph)
    : new Map<string, number>();
  const activeSet = listed
    ? new Set([...listed.map((w) => w.id), ...(selectedId ? [selectedId] : [])])
    : computeActiveSet({
        selectedId: focusId,
        distances,
        focusedPhase: focus.focusedPhase?.phase,
        focusedGroup: focus.focusedCard?.key,
        grouping,
        graph: viewGraph,
      });
  const mapActiveSet = selectedId && !listed && !showRelatives ? new Set([selectedId]) : activeSet;
  const nodeState = (id: string): NodeState =>
    !mapActiveSet
      ? "neutral"
      : id === selectedId
        ? "selected"
        : mapActiveSet.has(id)
          ? "ancestor"
          : "dimmed";

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // A dialog takes Escape for itself; the card stays.
      if (event.key !== "Escape" || document.querySelector("[data-slot=dialog-content]")) return;
      card.escape();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  });

  useUrlSync({
    mode,
    selectedId,
    groupBy: grouping.by,
    visibleGroups: grouping.visible,
    media,
    display,
    listFocus: card.listFocus,
  });

  useSelectionFit({
    transformRef,
    fitKey: selectedId
      ? [
          selectedId,
          media,
          mode,
          display,
          grouping.by,
          [...grouping.visible].sort().join(","),
          // Resizing the card changes the room left, so it refits.
          card.size,
        ].join("|")
      : null,
    selectedId,
    withRelatives: showRelatives,
    graph: viewGraph,
    layout,
    canvas,
    node: nodeSize,
    scale: FIT_SCALE,
  });

  // Timelines open on their first year, as wide as fits the screen (within
  // 40–80%), so the calendar reads from its top-left.
  const showTimelineStart = (ref: ReactZoomPanPinchRef, animationTime: number) => {
    const wrapper = ref.instance.wrapperComponent;
    if (!wrapper) return;
    const scale = Math.min(0.8, Math.max(0.4, (wrapper.clientWidth - 160) / canvas.width));
    const x = Math.max(72, (wrapper.clientWidth - canvas.width * scale) / 2);
    // The first lane just under the years' labels (under the bar along the
    // top, where there is one), so its name sits clear of them.
    const top = (parseFloat(getComputedStyle(wrapper).getPropertyValue("--top")) || 0) * 16;
    const header = layout.metrics.timeline.header * scale;
    ref.setTransform(x, top + 56 - header, scale, animationTime);
  };
  // Switching into a timeline starts it over the same way; a selection is
  // fitted instead.
  const lastModeRef = useRef(mode);
  useEffect(() => {
    if (lastModeRef.current === mode) return;
    lastModeRef.current = mode;
    const ref = transformRef.current;
    if (!ref || mode === "recommended" || selectedId) return;
    // Two frames, so the library's ResizeObserver (which cancels in-flight
    // animations on resize) has already seen the new canvas.
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => showTimelineStart(ref, motionMs(300)));
    });
    return () => cancelAnimationFrame(raf);
  });

  // Tabbing onto a poster outside the viewport pans it to the center: the
  // wrapper's native scroll is pinned, so the browser can't scroll it in.
  const handleKeyboardFocus = (id: string) => {
    const ref = transformRef.current;
    const wrapper = ref?.instance.wrapperComponent;
    const element = document.getElementById(id);
    if (!ref || !wrapper || !element) return;
    const view = wrapper.getBoundingClientRect();
    const poster = element.getBoundingClientRect();
    const inView =
      poster.left >= view.left &&
      poster.right <= view.right &&
      poster.top >= view.top + 88 &&
      poster.bottom <= view.bottom - 88;
    if (inView) return;
    const { positionX, positionY, scale } = ref.instance.state;
    const dx = view.left + view.width / 2 - (poster.left + poster.width / 2);
    const dy = view.top + view.height / 2 - (poster.top + poster.height / 2);
    ref.setTransform(positionX + dx, positionY + dy, scale, motionMs(250));
  };

  const handleSelect = (id: string) => {
    card.select(selectedId === id ? null : id);
  };

  const handleVisibleGroupsChange = (visible: Set<string>) => {
    // At least one group stays on screen.
    if (visible.size === 0) return;
    setGrouping((current) => ({ ...current, visible }));
  };

  const handleGroupByChange = (by: GroupBy) => {
    setGrouping((current) => regroup(current, by, WORKS));
  };

  const handleMediaChange = (next: MediaFilter) => {
    setMedia(next);
    // A selection whose kind is filtered out leaves the map.
    const selected = selectedId ? WORK_BY_ID.get(selectedId) : undefined;
    if (selected && !next.includes(mediumOf(selected))) card.select(null);
  };

  // A pick from search or the card's list may be filtered out: show its
  // media and group first, so selecting it fits the view to it.
  const reveal = (id: string) => {
    const work = WORK_BY_ID.get(id);
    if (!work) return false;
    setMedia((current) => withMedium(current, mediumOf(work)));
    const key = groupKeyOf(work, liveGrouping.by);
    if (!liveGrouping.visible.has(key)) {
      setGrouping((current) => ({ ...current, visible: new Set([...current.visible, key]) }));
    }
    return true;
  };
  const handleSearchSelect = (id: string) => {
    if (reveal(id)) card.select(id);
  };
  const [worksDisplay, setWorksDisplay] = useState<WorksDisplay>(
    isWorksDisplay(display) ? display : DEVICE_DISPLAY,
  );
  const [listSelecting, setListSelecting] = useState(false);
  // The card opens where it's asked for, home included. Moving to another
  // screen (the bar's and the views' own links' alone) closes it; the map
  // and the list are one screen, the works', and keep it.
  const showDisplay = (target: DisplayTarget) => {
    const next = target === "works" ? worksDisplay : target;
    if (isWorksDisplay(next)) setWorksDisplay(next);
    if (viewOf(next) !== viewOf(display)) card.close();
    // Another screen, or the works laid out another way: the menu or panel
    // that took you there closes.
    if (next !== display) closeOverlays();
    setListSelecting(false);
    setDisplay(next);
  };

  // Back (and Forward) between screens: each screen is a step in the
  // history (see use-url-sync.ts); this shows the one the address now names.
  useEffect(() => {
    const onPop = () => {
      const { pathname, search } = window.location;
      const page = pageOf(pathname);
      const target = parseUrlState(search, pathname).display;
      // A path with no layout of its own: the works as last laid out, else
      // the screen it names (the paths are the screens' names).
      showDisplay(target ?? (page === null ? "home" : (page as DisplayTarget)));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  });

  const visibleWorks = viewGraph.works.filter((w) => isWorkVisible(w, grouping));
  const visibleIds = new Set(visibleWorks.map((w) => w.id));
  const edges = edgesToDraw(mode, viewGraph.edges);
  // Nubs follow the drawn edges, so none show where lines are hidden.
  const edgeVisibility = computeEdgeVisibility(visibleIds, mapActiveSet, { ...viewGraph, edges });

  const axis: Axis = mode === "recommended" ? "y" : "x";
  const geometry = computeEdgeGeometry(
    axis === "y" ? canvas.height : canvas.width,
    axis === "y" ? layout.rowCount : layout.totalLanes,
    axis === "y" ? nodeSize.height : nodeSize.width,
    axis === "y" ? (layout.headerPx ?? 0) : 0,
  );

  const map = (
    <TransformWrapper
      minScale={MIN_ZOOM}
      maxScale={MAX_ZOOM}
      initialScale={INITIAL_ZOOM}
      limitToBounds={false}
      centerOnInit={false}
      doubleClick={{ step: 0.6, mode: "zoomIn" }}
      // Desktop wheel and trackpad input is handled by attachDesktopInput.
      wheel={{ disabled: true }}
      pinch={{ step: 5 }}
      onTransform={(_ref, state) => {
        setZoomPercent(state.scale);
        focus.clearHover();
      }}
      // Dragging may overshoot; it eases back once released.
      onPanningStop={(ref) => {
        const { positionX: x, positionY: y, scale } = ref.instance.state;
        const next = keepInView(ref, { x, y, scale });
        if (next.x !== x || next.y !== y) ref.setTransform(next.x, next.y, scale, motionMs(200));
      }}
      onInit={(ref) => {
        transformRef.current = ref;
        attachDesktopInput(ref, { minScale: MIN_ZOOM, maxScale: MAX_ZOOM });
        // A linked work is fitted by the selection fit; otherwise start at
        // the Avengers, or a timeline's first year.
        if (selectedId) return;
        if (mode !== "recommended") {
          showTimelineStart(ref, 0);
        } else if (AVENGERS_ID && document.getElementById(AVENGERS_ID)) {
          ref.zoomToElement(AVENGERS_ID, { scale: INITIAL_ZOOM }, 0);
        } else {
          ref.fitToView({ animationTime: 0 });
        }
      }}
    >
      {(utils) => (
        <div>
          <TransformComponent
            // `!`: the library's fit-content wrapper sizing breaks its viewport math.
            wrapperClass="!block !h-screen !w-full hud-ground"
            contentClass="!items-start"
          >
            <div
              className="relative"
              style={{ width: canvas.width, height: canvas.height }}
              role="presentation"
              data-pan={layout.timeline ? "tight" : undefined}
              onClick={() => {
                card.select(null);
                focus.clearPinned();
              }}
              onPointerMove={focus.onPointerMove}
              onPointerLeave={focus.onPointerLeave}
            >
              <MapBackdrop
                groupBy={grouping.by}
                groupCards={groupCards}
                phaseBands={phaseBands}
                sagaBands={sagaBands}
                timeline={timeline}
                focusedCardKey={focus.focusedCard?.key}
                pinnedId={focus.pinnedId}
                onTogglePinned={focus.togglePinned}
              />
              <GraphEdges
                edges={edges}
                positions={layout.positions}
                activeSet={mapActiveSet}
                centerId={focusId}
                distances={distances}
                visibleIds={visibleIds}
                axis={axis}
                {...geometry}
                canvas={canvas}
                nodeSpan={axis === "y" ? layout.metrics.node.width : layout.metrics.node.height}
                zoom={zoomPercent}
              />
              {visibleWorks.map((work) => {
                const pos = layout.positions.get(work.id)!;
                return (
                  <GraphNode
                    key={work.id}
                    work={work}
                    {...pointToPx(pos, canvas)}
                    state={nodeState(work.id)}
                    delay={
                      mapActiveSet?.has(work.id) ? Math.abs(distances.get(work.id) ?? 0) * 0.06 : 0
                    }
                    onSelect={handleSelect}
                    onKeyboardFocus={handleKeyboardFocus}
                    axis={axis}
                    hasIncoming={edgeVisibility.hasIncoming.has(work.id)}
                    hasOutgoing={edgeVisibility.hasOutgoing.has(work.id)}
                    art={art}
                    size={nodeSize}
                  />
                );
              })}
            </div>
          </TransformComponent>

          {layout.timeline && <TimelineLabels grid={layout.timeline} canvas={canvas} />}
          <PosterTooltip />
          {focus.hoverChipAt && (focus.focusedPhase || focus.focusedCard) && (
            <GroupHoverChip
              key={focus.hoverChipAt.id}
              label={
                focus.focusedPhase
                  ? t.phase(focus.focusedPhase.phase)
                  : groupLabel(grouping.by, focus.focusedCard!.key)
              }
              dot={
                focus.focusedPhase
                  ? { color: focus.focusedPhase.borderColor }
                  : { className: focus.focusedCard!.colorClass }
              }
              count={activeSet?.size ?? 0}
              initial={focus.hoverChipAt}
            />
          )}

          <ZoomFab
            zoom={zoomPercent}
            minZoom={MIN_ZOOM}
            maxZoom={MAX_ZOOM}
            onZoomIn={() => utils.zoomIn(0.25, motionMs(200))}
            onZoomOut={() => utils.zoomOut(0.25, motionMs(200))}
            onFit={() => utils.fitToView({ animationTime: motionMs(200) })}
          />
        </div>
      )}
    </TransformWrapper>
  );

  return (
    <>
      {/* The screen, beside the sidebar on the widest screens: the sidebar
          is no part of it, so whatever stands fixed on the screen (the card,
          the bars over a view, the picking glow) is placed within this, which
          contains it, not the window. */}
      <div
        className={cn(
          "relative h-dvh xl:ml-(--rail) xl:contain-[layout] xl:has-data-[pane=right]:[--pane:var(--side-width)]",
          // Room at the top for the bar of the screen's own controls (and on
          // Places the strip of places under it), on the widest screens.
          display === "places" || display === "characters"
            ? "xl:[--top:9rem]"
            : hasViewBar(display) && "xl:[--top:4.5rem]",
        )}
      >
        {display === "home" ? (
          <HomeView
            selectedId={selectedId}
            cardShown={card.current !== null}
            onOpenWork={(id, panel) => {
              if (!reveal(id)) return;
              card.select(id, panel);
              // A list out wants the whole card, as from the card's own tabs.
              if (panel) card.setSize("large");
            }}
            onOpenRoute={(id) => card.openRoute(id)}
            onExplore={(target, order) => {
              if (order) setMode(order);
              showDisplay(target);
            }}
            onOpenMap={(id) => {
              setMode("recommended");
              showDisplay("map");
              if (id) handleSearchSelect(id);
            }}
            onMarkInList={() => {
              // Marking several from home: every work out, in the list, as
              // posters, in the recommended order, nothing folded away.
              setMode("recommended");
              setGrouping({
                by: "franchise",
                visible: new Set(GROUPS.franchise.map((g) => g.key)),
              });
              setMedia(MEDIA);
              setArt("poster");
              unfoldAll("works:");
              showDisplay("list");
              setListSelecting(true);
            }}
          />
        ) : display === "map" ? (
          <>
            {map}
            {mode === "recommended" && card.current === null && <MapLegend />}
          </>
        ) : display === "help" ? (
          <HelpPage />
        ) : display === "about" ? (
          <AboutPage />
        ) : display === "settings" ? (
          <SettingsPage />
        ) : display === "places" ? (
          <Suspense fallback={<ScreenLoader />}>
            <PlacesView
              selectedId={selectedId}
              onSelect={(id) => card.select(id)}
              onDeselect={card.close}
              cardShown={card.current !== null}
            />
          </Suspense>
        ) : display === "character-tiles" || display === "character-list" ? (
          <CharacterTiles
            currentId={current?.kind === "character" ? current.id : null}
            rows={display === "character-list"}
            onPick={(id) => card.openCharacter(id, "search")}
          />
        ) : display === "characters" ? (
          <Suspense fallback={<ScreenLoader />}>
            <CharacterMap
              currentId={current?.kind === "character" ? current.id : null}
              onPick={(id) => card.openCharacter(id, "search")}
              onDeselect={card.close}
              pickedEarth={current?.kind === "earth" ? current.id : null}
              onPickEarth={(earth) => (earth ? card.openEarth(earth) : card.close())}
              cardShown={card.current !== null}
            />
          </Suspense>
        ) : (
          <ListView
            mode={mode}
            grouping={grouping}
            graph={viewGraph}
            selectedId={selectedId}
            activeSet={selectedId || listed ? activeSet : null}
            onSelect={handleSelect}
            cardShown={card.current !== null}
            selecting={listSelecting}
            onSelectingChange={setListSelecting}
            tiles={display === "tiles"}
          />
        )}
        <DetailPanel
          view={card.current}
          previous={card.previous}
          graph={graph}
          onClose={card.close}
          onBack={card.back}
          onTogglePanel={(panel) => {
            card.togglePanel(panel);
            card.setSize("large");
          }}
          onPick={(id) => reveal(id) && card.pick(id)}
          size={card.size}
          onResize={card.resize}
          onCharacter={(id) => card.openCharacter(id, "card")}
        />
      </div>

      <CommandBar
        selectedId={selectedId}
        display={display}
        onDisplayChange={showDisplay}
        onProgressOpen={() => showDisplay("home")}
        onRouteOpen={(id) => card.openRoute(id)}
        onCharacterOpen={(id) => card.openCharacter(id, "search")}
        onSearchSelect={(id) => handleSearchSelect(id)}
        mode={mode}
        onModeChange={setMode}
        media={liveMedia}
        onMediaChange={handleMediaChange}
        grouping={liveGrouping}
        onVisibleGroupsChange={handleVisibleGroupsChange}
        onGroupByChange={handleGroupByChange}
        selecting={listSelecting}
        onSelectingChange={setListSelecting}
      />
    </>
  );
}
