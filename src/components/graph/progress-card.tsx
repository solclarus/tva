import { FRANCHISE_META } from "@/data/works";
import { useI18n } from "@/lib/i18n";
import type { Progress, Tally } from "@/lib/progress";

const percent = ({ watched, total }: Tally) =>
  total > 0 ? Math.round((watched / total) * 100) : 0;

// One named ratio: a name, a bar, and the figure. The bar's track is a light
// step of its fill, so the whole length reads as the whole.
function MeterRow({ name, tally, dot }: { name: string; tally: Tally; dot?: string }) {
  const { t } = useI18n();
  return (
    <li className="grid grid-cols-[minmax(0,8.5rem)_1fr_auto] items-center gap-x-3 text-xs sm:grid-cols-[minmax(0,10rem)_1fr_auto]">
      <span className="flex min-w-0 items-center gap-2">
        {dot && <span className={`size-2 shrink-0 rounded-full ${dot}`} aria-hidden />}
        <span className="truncate">{name}</span>
      </span>
      {/* The figure beside it says the same for screen readers. */}
      <span aria-hidden className="h-2 overflow-hidden rounded-full bg-marquee/15">
        <span
          className="block h-full rounded-full bg-marquee transition-[width] duration-500"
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
