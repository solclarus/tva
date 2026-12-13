import { useEffect, useMemo, useRef, useState } from "react";

import {
  type EarthId,
  FRANCHISE_META,
  isUpcoming,
  type Franchise,
  type WorkNode,
} from "@/data/works";
import { useBulkMark } from "@/lib/bulk-mark";
import { useFolded } from "@/lib/folded";
import type { Grouping } from "@/lib/graph/groups";
import { timelineYear, type ViewMode } from "@/lib/graph/layout";
import { listPhaseOf, listSections, runKey, type ListSection } from "@/lib/graph/list";
import { WORK_BY_ID, type WorkGraph } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { CardShade } from "./card-parts";
import { FOLD_AREA, FoldButton, useFoldClicks } from "./fold";
import { ICON } from "./icons";
import { EarthTag, FranchiseTag, GROUP_TAG } from "./medium-badge";
import { PhoneHeader } from "./phone-header";
import { SelectionBar } from "./selection-bar";
import { WorkRow, WorkTile } from "./work-row";

interface Props {
  mode: ViewMode;
  grouping: Grouping;
  graph: WorkGraph;
  selectedId: string | null;
  // Highlighted works (a selection and its relatives), or null.
  activeSet: Set<string> | null;
  onSelect: (id: string) => void;
  cardShown: boolean;
  // Picking several works to mark at once, started from the bar's view
  // controls or a long press, and held above so the bar shows it.
  selecting: boolean;
  onSelectingChange: (on: boolean) => void;
  // The works as tiles, posters large in a grid, rather than rows.
  tiles?: boolean;
}

export function ListView({
  mode,
  grouping,
  graph,
  selectedId,
  activeSet,
  onSelect,
  cardShown,
  selecting,
  onSelectingChange,
  tiles = false,
}: Props) {
  const { t, groupLabel } = useI18n();
  const folded = useFolded();
  const foldArea = useFoldClicks<HTMLDivElement>(folded.toggle);
  const sectionLabel = (section: ListSection) =>
    section.kind === "group" ? groupLabel(section.by, section.key) : t.decade(section.decade);
  // The sections and their runs depend only on the order, filters and
  // graph, not on picking or the selection.
  const sections = useMemo(
    () =>
      listSections(mode, grouping, graph).map((section) => ({
        ...section,
        runs: runsOf(section.works, mode),
      })),
    [mode, grouping, graph],
  );
  const ordered = useMemo(() => sections.flatMap((section) => section.works), [sections]);

  // Marking several works at once (see bulk-mark.ts). While on, a tap
  // flips a row between watched and not instead of opening it (kept at
  // once), and shift-click sets the run since the last to the same.
  const bulk = useBulkMark();
  const [anchor, setAnchor] = useState<string | null>(null);
  const setSelecting = onSelectingChange;
  const stopSelecting = () => setSelecting(false);
  // Leaving keeps every change; the next round counts afresh.
  const [wasSelecting, setWasSelecting] = useState(selecting);
  if (wasSelecting !== selecting) {
    setWasSelecting(selecting);
    if (!selecting) {
      bulk.reset();
      setAnchor(null);
    }
  }
  const pick = (id: string, event: React.MouseEvent) => {
    const on = !bulk.isOn(id);
    const from = anchor && event.shiftKey ? ordered.findIndex((w) => w.id === anchor) : -1;
    const to = ordered.findIndex((w) => w.id === id);
    const run = from >= 0 ? ordered.slice(Math.min(from, to), Math.max(from, to) + 1) : [];
    bulk.setMany(
      (run.length > 0 ? run : [ordered[to]]).filter((w) => !isUpcoming(w)).map((w) => w.id),
      on,
    );
    setAnchor(id);
  };
  // A long press on a work starts marking with it flipped (or, already
  // marking, flips it as a tap would); the click its release makes is
  // swallowed so it doesn't undo that.
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  const pressed = useRef(false);
  const endPress = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  };
  const longPress = {
    onPointerDown: (event: React.PointerEvent) => {
      pressed.current = false;
      if (event.button !== 0) return;
      const row = (event.target as Element).closest<HTMLElement>('li[id^="list-"]');
      const work = row && WORK_BY_ID.get(row.id.slice("list-".length));
      if (!work || isUpcoming(work)) return;
      const timer = window.setTimeout(() => {
        press.current = null;
        pressed.current = true;
        navigator.vibrate?.(10);
        if (!selecting) setSelecting(true);
        bulk.flip(work.id);
        setAnchor(work.id);
      }, 450);
      press.current = { timer, x: event.clientX, y: event.clientY };
    },
    onPointerMove: (event: React.PointerEvent) => {
      const start = press.current;
      if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) endPress();
    },
    onPointerUp: endPress,
    onPointerCancel: endPress,
    onClickCapture: (event: React.MouseEvent) => {
      if (!pressed.current) return;
      pressed.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
    // A phone's long press would open its own menu over the poster.
    onContextMenu: (event: React.MouseEvent) => {
      if (press.current || pressed.current) event.preventDefault();
    },
  };
  useEffect(() => endPress, []);

  // Escape leaves selecting before anything else hears it.
  useEffect(() => {
    if (!selecting) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopImmediatePropagation();
      stopSelecting();
    };
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  });
  useEffect(() => {
    if (!selectedId) return;
    const row = document.getElementById(`list-${selectedId}`);
    const rect = row?.getBoundingClientRect();
    if (!row || !rect) return;
    // Clear of the detail panel above and the command bar below.
    if (rect.top < 140 || rect.bottom > window.innerHeight - 100) {
      row.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [selectedId]);

  return (
    <main
      {...longPress}
      className={cn(
        // The same on both sides: clear of the controls' column on the right
        // where there is one (lg), and of nothing once they line the top (xl).
        "h-dvh overflow-y-auto overscroll-contain hud-ground px-3 transition-[padding] duration-200 sm:px-6 lg:px-28 xl:pr-6",
        // Room for the marking bar at the foot always, so starting to mark
        // never moves the list.
        "pb-44 lg:pb-24",
        // The list stays put under the card, which floats over it.
        "pt-4 lg:pt-20 xl:pt-[calc(var(--top)+2rem)] xl:pl-6",
      )}
    >
      <PhoneHeader
        icon={ICON.works}
        screen={t.displayWorks}
        className="-top-4 -mx-3 -mt-4 mb-3 sm:-mx-6"
      />
      {/* Sections close together, an open one's room after its works: a
          folded one is its heading alone, close under the last. */}
      <div ref={foldArea} className="@container mx-auto flex w-full max-w-7xl flex-col gap-3">
        {sections.map((section) => {
          const key = `works:${section.kind === "group" ? section.key : section.decade}`;
          const shut = folded.isFolded(key);
          return (
            <section
              key={key}
              data-fold={key}
              // Its frame drawn inside its edge: sections sit close.
              className={cn(
                FOLD_AREA,
                "-outline-offset-2 transition-[outline-color,background-color] duration-200",
                selecting && PICK_FRAME.section,
                selecting && wholeOn(section.works, bulk.isOn) && PICKED,
              )}
            >
              <div className={cn("relative", !shut && "mb-head")}>
                <h2 className="min-w-0 text-sm font-medium text-muted-foreground">
                  <FoldButton open={!shut} onToggle={() => folded.toggle(key)}>
                    {section.kind !== "group" ? (
                      sectionLabel(section)
                    ) : section.by === "franchise" ? (
                      <FranchiseTag franchise={section.key as Franchise} className={GROUP_TAG} />
                    ) : (
                      <EarthTag earth={section.key as EarthId} className={GROUP_TAG} />
                    )}
                    <span className="font-normal tabular-nums">
                      {t.workCount(section.works.length)}
                    </span>
                  </FoldButton>
                </h2>
                {/* Over the heading's end rather than beside it, so the
                  heading (and a folded one's band) runs the full width and
                  doesn't change as marking starts. */}
                <span
                  className={cn(
                    "absolute top-1/2 right-1 -translate-y-1/2",
                    !selecting && "invisible",
                  )}
                  aria-hidden={!selecting || undefined}
                >
                  <SelectAll
                    works={section.works}
                    isOn={bulk.isOn}
                    onChange={bulk.setMany}
                    label={sectionLabel(section)}
                    disabled={!selecting}
                    scope="section"
                  />
                </span>
              </div>
              {!shut && (
                <div className="flex flex-col gap-block pb-section">
                  {section.runs.map((run) => (
                    <div
                      key={run.works[0].id}
                      className={cn(
                        run.kind === "phase" &&
                          selecting && [
                            "-m-1 rounded-item p-1 -outline-offset-1 transition-[outline-color,background-color] duration-200",
                            PICK_FRAME.run,
                            wholeOn(run.works, bulk.isOn) && PICKED,
                          ],
                      )}
                    >
                      {/* A franchise's own run under its own section needs no
                      heading of its own. */}
                      {!(
                        section.kind === "group" &&
                        section.by === "franchise" &&
                        run.kind === "franchise"
                      ) && (
                        <h3 className="mb-2 flex items-center gap-2 px-2 text-xs font-medium text-muted-foreground">
                          {run.kind === "phase" ? (
                            // Named with its franchise's tag where nothing above names it.
                            <>
                              {/* Under its franchise's own section, the phase
                              alone: the tag above already names it. */}
                              {!(section.kind === "group" && section.by === "franchise") && (
                                <FranchiseTag franchise={run.works[0].franchise} small />
                              )}
                              {t.phase(run.phase)}
                              {/* A phase picked whole at once, too; its room kept while not
                                  marking. */}
                              <span
                                className={cn("ml-auto", !selecting && "invisible")}
                                aria-hidden={!selecting || undefined}
                              >
                                <SelectAll
                                  works={run.works}
                                  isOn={bulk.isOn}
                                  onChange={bulk.setMany}
                                  label={t.phase(run.phase)}
                                  disabled={!selecting}
                                  scope="run"
                                />
                              </span>
                            </>
                          ) : run.kind === "franchise" ? (
                            <FranchiseTag franchise={run.franchise} small />
                          ) : (
                            run.year
                          )}
                        </h3>
                      )}
                      <ol
                        // No text selection or phone menu under a long press:
                        // the app's own rule (globals.css).
                        className={cn(
                          tiles
                            ? "grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2 @3xl:grid-cols-[repeat(auto-fill,minmax(8rem,1fr))]"
                            : "grid grid-cols-1 gap-1 @3xl:grid-cols-2 @6xl:grid-cols-3",
                        )}
                      >
                        {run.works.map((work) => {
                          const Item = tiles ? WorkTile : WorkRow;
                          return (
                            <Item
                              key={work.id}
                              id={`list-${work.id}`}
                              work={work}
                              selected={work.id === selectedId}
                              dimmed={activeSet !== null && !activeSet.has(work.id)}
                              check={
                                selecting
                                  ? {
                                      checked: bulk.isOn(work.id),
                                      changed: bulk.changed(work.id),
                                      disabled: isUpcoming(work),
                                    }
                                  : undefined
                              }
                              onSelect={selecting ? pick : onSelect}
                            />
                          );
                        })}
                      </ol>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
      {/* With a card open, the list behind it steps back under a light
          shade, staying where it was. */}
      {cardShown && <CardShade />}
      {/* Picking lights the screen's edges, so the mode can't be missed. */}
      {selecting && <div aria-hidden className="select-glow" />}
      {selecting && <SelectionBar count={bulk.changes} onDone={stopSelecting} />}
    </main>
  );
}

// Picking, a section or an MCU phase is framed: dashed while its own Select
// all is pointed at (each kept to its own scope), solid once it's all picked.
const PICK_FRAME = {
  section:
    "has-[[data-select-all=section]:hover]:outline-2 has-[[data-select-all=section]:hover]:outline-marquee/50 has-[[data-select-all=section]:hover]:outline-dashed",
  run: "has-[[data-select-all=run]:hover]:outline-2 has-[[data-select-all=run]:hover]:outline-marquee/50 has-[[data-select-all=run]:hover]:outline-dashed",
};
const PICKED = "bg-marquee/5 outline-2 outline-marquee/70 outline-solid";

// Whether every work that can be marked in a section stands watched.
function wholeOn(works: WorkNode[], isOn: (id: string) => boolean): boolean {
  const ids = works.filter((w) => !isUpcoming(w)).map((w) => w.id);
  return ids.length > 0 && ids.every(isOn);
}

// A section's every work, watched in one tap, or (all watched) unwatched.
function SelectAll({
  works,
  isOn,
  onChange,
  label,
  disabled = false,
  scope,
}: {
  works: WorkNode[];
  isOn: (id: string) => boolean;
  onChange: (ids: readonly string[], on: boolean) => void;
  label: string;
  disabled?: boolean;
  // What it takes, for the frame shown while it's pointed at: a section, or
  // an MCU phase in one.
  scope: "section" | "run";
}) {
  const { t } = useI18n();
  const ids = works.filter((w) => !isUpcoming(w)).map((w) => w.id);
  if (ids.length === 0) return null;
  const all = wholeOn(works, isOn);
  const text = all ? t.deselectAll : t.selectAll;
  return (
    <button
      type="button"
      onClick={() => onChange(ids, !all)}
      disabled={disabled}
      tabIndex={disabled ? -1 : undefined}
      aria-label={`${text}: ${label}`}
      data-select-all={scope}
      className="shrink-0 rounded-full px-2 py-0.5 text-xs whitespace-nowrap text-muted-foreground transition-colors hover:bg-tint/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
    >
      {text}
    </button>
  );
}

// A section's works in runs under small headings. On the timelines a
// year, consecutive works of one year sharing a run. In recommended order
// the MCU first, phase by phase, then each other franchise as it first
// comes: works alike (the same `key`) share one run wherever they fall,
// each run keeping its works' order.
type Run = { key: string; works: WorkNode[]; dot?: string } & (
  | { kind: "phase"; phase: number }
  | { kind: "franchise"; franchise: Franchise }
  | { kind: "year"; year: number }
);
function runsOf(works: WorkNode[], mode: ViewMode): Run[] {
  const runs: Run[] = [];
  for (const work of works) {
    let run: Run;
    if (mode !== "recommended") {
      const year = timelineYear(work, mode);
      run = { key: `year:${year}`, kind: "year", year, works: [work] };
    } else if (listPhaseOf(work) !== undefined) {
      run = { key: runKey(work), kind: "phase", phase: listPhaseOf(work)!, works: [work] };
    } else {
      const { franchise } = work;
      run = {
        key: runKey(work),
        kind: "franchise",
        franchise,
        dot: FRANCHISE_META[franchise].colorClass,
        works: [work],
      };
    }
    const same = mode === "recommended" ? runs.find((r) => r.key === run.key) : runs.at(-1);
    if (same?.key === run.key) same.works.push(work);
    else runs.push(run);
  }
  if (mode !== "recommended") return runs;
  const phases = runs
    .filter((r) => r.kind === "phase")
    .sort((a, b) => (a.kind === "phase" && b.kind === "phase" ? a.phase - b.phase : 0));
  return [...phases, ...runs.filter((r) => r.kind !== "phase")];
}
