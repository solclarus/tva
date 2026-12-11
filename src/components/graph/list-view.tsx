import { useEffect, useMemo, useRef, useState } from "react";

import { FRANCHISE_META, isUpcoming, type Franchise, type WorkNode } from "@/data/works";
import { GROUPS, type Grouping } from "@/lib/graph/groups";
import { timelineYear, type ViewMode } from "@/lib/graph/layout";
import { listPhaseOf, listSections, runKey, type ListSection } from "@/lib/graph/list";
import { WORK_BY_ID, type WorkGraph } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { setWatched, useWatched } from "@/lib/watched";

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
  const { t, franchiseLabel, groupLabel } = useI18n();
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

  // Picking several works to mark at once. While on, a tap checks a row
  // instead of opening it, and shift-click checks the run since the last.
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [anchor, setAnchor] = useState<string | null>(null);
  const setSelecting = onSelectingChange;
  const stopSelecting = () => setSelecting(false);
  // Leaving, however it's left, forgets what was picked.
  const [wasSelecting, setWasSelecting] = useState(selecting);
  if (wasSelecting !== selecting) {
    setWasSelecting(selecting);
    if (!selecting) {
      setPicked(new Set());
      setAnchor(null);
    }
  }
  const pick = (id: string, event: React.MouseEvent) => {
    const next = new Set(picked);
    const on = !picked.has(id);
    const from = anchor && event.shiftKey ? ordered.findIndex((w) => w.id === anchor) : -1;
    const to = ordered.findIndex((w) => w.id === id);
    const run = from >= 0 ? ordered.slice(Math.min(from, to), Math.max(from, to) + 1) : [];
    for (const work of run.length > 0 ? run : [ordered[to]]) {
      if (isUpcoming(work)) continue;
      if (on) next.add(work.id);
      else next.delete(work.id);
    }
    setPicked(next);
    setAnchor(id);
  };
  // A long press on a work starts picking with it checked (or, already
  // picking, checks it as a tap would); the click its release makes is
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
        if (!selecting) {
          setSelecting(true);
          setPicked(new Set([work.id]));
        } else {
          const next = new Set(picked);
          if (next.has(work.id)) next.delete(work.id);
          else next.add(work.id);
          setPicked(next);
        }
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

  const markPicked = (on: boolean) => {
    // The picked stay picked, so the bar's mark, now flipped, undoes it.
    setWatched([...picked], on);
  };
  // The bar's one mark undoes what the picked already are: all watched,
  // it unmarks them; otherwise it marks them.
  const watched = useWatched();
  const allWatched = picked.size > 0 && [...picked].every((id) => watched.has(id));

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
        selecting ? "pb-44 lg:pb-24" : "pb-28 lg:pb-8",
        // The list stays put under the card, which floats over it.
        "pt-4 lg:pt-20 xl:pt-[calc(var(--top)+2rem)] xl:pl-6",
      )}
    >
      <div className="@container mx-auto flex w-full max-w-7xl flex-col gap-6">
        {sections.map((section) => (
          <section
            key={section.kind === "group" ? section.key : section.decade}
            // Picking: a section picked whole is framed, and so, dashed, is
            // the one its Select all would take.
            className={cn(
              "rounded-surface outline-offset-2 transition-[outline-color,background-color] duration-200 sm:outline-offset-8",
              selecting &&
                "has-[[data-select-all]:hover]:outline-2 has-[[data-select-all]:hover]:outline-marquee/50 has-[[data-select-all]:hover]:outline-dashed",
              selecting &&
                wholePicked(section.works, picked) &&
                "bg-marquee/5 outline-2 outline-marquee/70 outline-solid",
            )}
          >
            <div className="mb-2 flex items-center justify-between gap-2 px-2">
              <h2 className="flex items-baseline gap-2 text-xs font-medium text-muted-foreground">
                {section.kind === "group" && (
                  <span
                    className={cn("size-2 self-center rounded-full", groupDot(section))}
                    aria-hidden
                  />
                )}
                {sectionLabel(section)}
                <span className="font-normal tabular-nums">
                  {t.workCount(section.works.length)}
                </span>
              </h2>
              {selecting && (
                <SelectAll
                  works={section.works}
                  picked={picked}
                  onChange={setPicked}
                  label={sectionLabel(section)}
                />
              )}
            </div>
            <div className="flex flex-col gap-3">
              {section.runs.map((run) => (
                <div key={run.works[0].id}>
                  {/* A franchise's own run under its own section needs no
                      heading of its own. */}
                  {!(
                    section.kind === "group" &&
                    section.by === "franchise" &&
                    run.kind === "franchise"
                  ) && (
                    <h3 className="mb-1 flex items-center gap-1.5 px-2 text-[0.6875rem] font-medium text-muted-foreground">
                      {run.dot && (
                        <span className={`size-1.5 rounded-full ${run.dot}`} aria-hidden />
                      )}
                      {run.kind === "phase"
                        ? // Named with its franchise, as on the card: "MCU · Phase 1".
                          `${franchiseLabel(run.works[0].franchise)} · ${t.phase(run.phase)}`
                        : run.kind === "franchise"
                          ? franchiseLabel(run.franchise)
                          : run.year}
                    </h3>
                  )}
                  <ol
                    // No text selection or phone menu under a long press.
                    className={cn(
                      "select-none [-webkit-touch-callout:none]",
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
                              ? { checked: picked.has(work.id), disabled: isUpcoming(work) }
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
          </section>
        ))}
      </div>
      {/* With a card open, the list behind it steps back under a light
          shade, staying where it was. */}
      {cardShown && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-30 animate-in bg-shade duration-200 fade-in"
        />
      )}
      {/* Picking lights the screen's edges, so the mode can't be missed. */}
      {selecting && <div aria-hidden className="select-glow" />}
      {selecting && (
        <SelectionBar
          count={picked.size}
          allWatched={allWatched}
          onToggle={() => markPicked(!allWatched)}
          onDone={stopSelecting}
        />
      )}
    </main>
  );
}

// Whether every work that can be picked in a section is.
function wholePicked(works: WorkNode[], picked: ReadonlySet<string>): boolean {
  const ids = works.filter((w) => !isUpcoming(w)).map((w) => w.id);
  return ids.length > 0 && ids.every((id) => picked.has(id));
}

function SelectAll({
  works,
  picked,
  onChange,
  label,
}: {
  works: WorkNode[];
  picked: ReadonlySet<string>;
  onChange: (picked: ReadonlySet<string>) => void;
  label: string;
}) {
  const { t } = useI18n();
  const ids = works.filter((w) => !isUpcoming(w)).map((w) => w.id);
  if (ids.length === 0) return null;
  const all = wholePicked(works, picked);
  const text = all ? t.deselectAll : t.selectAll;
  return (
    <button
      type="button"
      onClick={() => {
        const next = new Set(picked);
        for (const id of ids) {
          if (all) next.delete(id);
          else next.add(id);
        }
        onChange(next);
      }}
      aria-label={`${text}: ${label}`}
      data-select-all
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

// A franchise's or an Earth's color, for its section's dot.
function groupDot(section: Extract<ListSection, { kind: "group" }>): string | undefined {
  return GROUPS[section.by].find((g) => g.key === section.key)?.colorClass;
}
