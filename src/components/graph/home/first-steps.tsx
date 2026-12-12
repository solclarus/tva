import { ArrowLeft, Check, CheckCheck, Infinity as All, ListChecks, Sprout } from "lucide-react";
import { useEffect, useState } from "react";

import { isUpcoming, WORKS, type Franchise, type WorkNode } from "@/data/works";
import { FRANCHISE_ORDER } from "@/lib/graph/groups";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { setWatched } from "@/lib/watched";

import { toneOf } from "../icon-tones";
import { Poster } from "../poster";
import { RouteRows } from "./lists";
import { FOCUS } from "./shared";

// The One-Shots are the MCU's shorts outside the phases.
type Group = { key: string; phase?: number; franchise: Franchise; works: WorkNode[] };
function groupsToPick(): Group[] {
  const out = WORKS.filter((w) => !isUpcoming(w)).sort((a, b) =>
    a.releaseDate.localeCompare(b.releaseDate),
  );
  const mcu = out.filter((w) => w.franchise === "mcu");
  const phases = [...new Set(mcu.flatMap((w) => (w.phase ? [w.phase] : [])))].sort((a, b) => a - b);
  const groups: Group[] = phases.map((phase) => ({
    key: `phase-${phase}`,
    phase,
    franchise: "mcu",
    works: mcu.filter((w) => w.phase === phase),
  }));
  groups.push({ key: "one-shots", franchise: "mcu", works: mcu.filter((w) => !w.phase) });
  for (const franchise of FRANCHISE_ORDER.filter((f) => f !== "mcu")) {
    groups.push({ key: franchise, franchise, works: out.filter((w) => w.franchise === franchise) });
  }
  return groups.filter((g) => g.works.length > 0);
}

const GROUPS = groupsToPick();

// What's picked is a draft, marked only with Done: Back, or leaving home,
// marks nothing, so home asks again.
export function FirstSteps({
  onOpenRoute,
  onPicking,
}: {
  onOpenRoute: (id: string) => void;
  // On the posters to pick from (true), which want more room, or not.
  onPicking: (picking: boolean) => void;
}) {
  const { t } = useI18n();
  const [step, setStep] = useState<"ask" | "new" | "pick">("ask");
  const [draft, setDraft] = useState<ReadonlySet<string>>(new Set());
  // Gone while picking (a work marked from search, say): its tile's extra
  // room goes with it, should home ask again later.
  useEffect(() => () => onPicking(false), [onPicking]);
  const pick = (which: Group[]) => {
    setDraft(new Set(which.flatMap((g) => g.works.map((w) => w.id))));
    onPicking(true);
    setStep("pick");
  };

  if (step === "new") {
    return (
      <div className="flex min-h-0 flex-col gap-3">
        <Back onClick={() => setStep("ask")} />
        <p className="text-xs text-muted-foreground">{t.firstRoutes}</p>
        <div className="-mx-1 min-h-0 overflow-y-auto px-1 pb-1">
          <RouteRows onPick={onOpenRoute} />
        </div>
      </div>
    );
  }

  if (step === "pick") {
    return (
      <Picker
        groups={GROUPS}
        draft={draft}
        onChange={setDraft}
        onBack={() => {
          setDraft(new Set());
          onPicking(false);
          setStep("ask");
        }}
        onDone={() => {
          onPicking(false);
          setWatched([...draft], true);
        }}
      />
    );
  }

  const options = [
    { icon: Sprout, label: t.firstNew, hint: t.firstNewHint, go: () => setStep("new") },
    {
      icon: ListChecks,
      label: t.firstSome,
      hint: t.firstSomeHint,
      go: () => pick([]),
    },
    {
      icon: CheckCheck,
      label: t.firstMost,
      hint: t.firstMostHint,
      go: () => pick(GROUPS.filter((g) => g.franchise === "mcu")),
    },
    { icon: All, label: t.firstAll, hint: t.firstAllHint, go: () => pick(GROUPS) },
  ];
  return (
    <div className="flex w-full flex-col gap-3 lg:my-auto">
      <div>
        <p className="text-base/snug font-semibold text-balance">{t.firstAsk}</p>
        <p className="mt-1 text-xs text-muted-foreground">{t.firstWhy}</p>
      </div>
      <ul className="flex flex-col gap-2">
        {options.map(({ icon: Icon, label, hint, go }) => (
          <li key={label}>
            <button
              type="button"
              onClick={go}
              className={cn(
                "flex w-full items-center gap-3 rounded-surface border border-tint/15 bg-background/40 px-4 py-3 text-left transition-colors hover:border-marquee/60 hover:bg-marquee/10",
                FOCUS,
              )}
            >
              <Icon className="size-5 shrink-0 text-marquee" style={toneOf(Icon)} aria-hidden />
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-medium">{label}</span>
                <span className="text-xs text-muted-foreground">{hint}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Back({ onClick }: { onClick: () => void }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-1 self-start rounded-full py-1 pr-3 pl-2 text-xs text-muted-foreground transition-colors hover:bg-tint/10 hover:text-foreground",
        FOCUS,
      )}
    >
      <ArrowLeft className="size-3.5" aria-hidden />
      {t.firstBack}
    </button>
  );
}

function Picker({
  groups,
  draft,
  onChange,
  onBack,
  onDone,
}: {
  groups: Group[];
  draft: ReadonlySet<string>;
  onChange: (draft: ReadonlySet<string>) => void;
  onBack: () => void;
  onDone: () => void;
}) {
  const { t, titleOf, franchiseLabel } = useI18n();
  const set = (ids: string[], on: boolean) => {
    const next = new Set(draft);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    onChange(next);
  };
  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Back onClick={onBack} />
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {t.firstMarked(draft.size)}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">{t.firstPick}</p>
      <div className="-mx-1 flex min-h-0 flex-col gap-4 overflow-y-auto px-1 pb-1">
        {groups.map(({ key, phase, franchise, works }, i) => {
          const name =
            franchise !== "mcu" ? franchiseLabel(franchise) : phase ? t.phase(phase) : t.oneShots;
          const beyond = franchise !== "mcu" && groups[i - 1]?.franchise === "mcu";
          const all = works.every((w) => draft.has(w.id));
          const count = works.filter((w) => draft.has(w.id)).length;
          return (
            <section key={key} aria-label={name} className="flex flex-col gap-2">
              {beyond && (
                <p className="border-t border-tint/10 pt-3 font-mono text-xs text-marquee">
                  {t.firstBeyond}
                </p>
              )}
              <header className="flex items-center gap-2">
                <h3 className="text-xs font-medium">{name}</h3>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {count} / {works.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    set(
                      works.map((w) => w.id),
                      !all,
                    )
                  }
                  aria-label={`${all ? t.firstGroupNone : t.firstGroupAll}: ${name}`}
                  className={cn(
                    "ml-auto rounded-full border px-3 py-0.5 text-xs transition-colors",
                    all
                      ? "border-tint/20 text-muted-foreground hover:text-foreground"
                      : "border-marquee/50 text-foreground hover:bg-marquee/15",
                    FOCUS,
                  )}
                >
                  {all ? t.firstGroupNone : t.firstGroupAll}
                </button>
              </header>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-1.5 lg:grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] lg:gap-2">
                {works.map((work) => {
                  const on = draft.has(work.id);
                  return (
                    <li key={work.id}>
                      <button
                        type="button"
                        onClick={() => set([work.id], !on)}
                        aria-pressed={on}
                        title={titleOf(work)}
                        aria-label={titleOf(work)}
                        className={cn(
                          "relative block aspect-2/3 w-full overflow-hidden rounded-thumb bg-muted ring-1 transition-[opacity,filter,box-shadow]",
                          on
                            ? "ring-2 ring-marquee"
                            : "opacity-55 ring-tint/15 saturate-50 hover:opacity-90 hover:saturate-100",
                          FOCUS,
                        )}
                      >
                        <Poster work={work} />
                        {on && (
                          <span className="absolute top-1 right-1 grid size-4 place-items-center rounded-full bg-marquee text-background shadow">
                            <Check className="size-3" strokeWidth={3} aria-hidden />
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-tint/10 pt-3">
        <button
          type="button"
          onClick={onDone}
          // Nothing marked, there's no next work to go on to yet.
          disabled={draft.size === 0}
          className={cn(
            "rounded-full bg-marquee px-5 py-1.5 text-xs font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-40",
            FOCUS,
          )}
        >
          {t.firstDone}
        </button>
      </div>
    </div>
  );
}
