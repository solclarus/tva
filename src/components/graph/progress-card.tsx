import { ChevronRight } from "lucide-react";

import { ROUTES } from "@/data/routes";
import { FRANCHISE_META } from "@/data/works";
import { WORK_GRAPHS } from "@/lib/graph/relations";
import { routeWorks } from "@/lib/graph/watch-order";
import { useI18n } from "@/lib/i18n";
import type { Progress, Tally } from "@/lib/progress";
import { totalRuntime } from "@/lib/runtime";

const percent = ({ watched, total }: Tally) =>
  total > 0 ? Math.round((watched / total) * 100) : 0;

// One named ratio: a name, a bar, and the figure. The bar's track is a light
// step of its fill, so the whole length reads as the whole.
function MeterRow({ name, tally, dot }: { name: string; tally: Tally; dot?: string }) {
  const { t } = useI18n();
  return (
    <li className="grid grid-cols-[minmax(0,8.5rem)_1fr_auto] items-center gap-x-3 text-xs sm:grid-cols-[minmax(0,10rem)_1fr_auto]">
      <span className="flex min-w-0 items-center gap-1.5">
        {dot && <span className={`size-2 shrink-0 rounded-full ${dot}`} aria-hidden />}
        <span className="truncate">{name}</span>
      </span>
      {/* The figure beside it says the same for screen readers. */}
      <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-marquee/15">
        <span
          className="block h-full rounded-full bg-marquee shadow-[0_0_8px_var(--marquee)] transition-[width] duration-500"
          style={{ width: `${percent(tally)}%` }}
        />
      </span>
      <span className="text-right text-muted-foreground tabular-nums">
        {t.worksOf(tally.watched, tally.total)}
      </span>
    </li>
  );
}

function MeterList({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-medium text-foreground/80">{title}</h3>
      <ul className="flex flex-col gap-2">{children}</ul>
    </section>
  );
}

// The breakdown: the MCU phase by phase, and every franchise.
export function ProgressBreakdown({ progress }: { progress: Progress }) {
  const { t, franchiseLabel } = useI18n();
  return (
    <div className="grid gap-6 sm:grid-cols-2 sm:gap-10">
      <MeterList title={t.byPhase}>
        {progress.phases.map((p) => (
          <MeterRow key={p.phase} name={t.phase(p.phase)} tally={p} />
        ))}
      </MeterList>
      <MeterList title={t.byFranchise}>
        {progress.franchises.map((f) => (
          <MeterRow
            key={f.franchise}
            name={franchiseLabel(f.franchise)}
            tally={f}
            dot={FRANCHISE_META[f.franchise].colorClass}
          />
        ))}
      </MeterList>
    </div>
  );
}

// Short themed paths, for watching one storyline rather than everything.
// Shown as a page of the menu; picking one opens it as the card.
export function RouteList({ onPick }: { onPick: (id: string) => void }) {
  const { t, locale } = useI18n();
  const ja = locale === "ja";
  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-xs text-muted-foreground">{t.routesIntro}</p>
      <ul className="flex flex-col gap-1.5">
        {ROUTES.map((route) => {
          // Routes span every kind of work, whatever the map's filters.
          const works = routeWorks(route, WORK_GRAPHS.all);
          const { minutes } = totalRuntime(works);
          return (
            <li key={route.id}>
              <button
                type="button"
                onClick={() => onPick(route.id)}
                className="flex size-full items-center gap-2 rounded-item bg-tint/5 p-2.5 text-left transition-colors hover:bg-tint/9 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">
                    {ja ? route.titleJa : route.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground tabular-nums">
                    {t.routeCount(works.length)}
                    {minutes > 0 && ` · ${t.duration(minutes)}`}
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
