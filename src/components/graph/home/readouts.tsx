import { Layers, Library } from "lucide-react";
import { useMemo } from "react";

import { FRANCHISE_META, isUpcoming, WORKS, type WorkNode, releaseYear } from "@/data/works";
import { useI18n } from "@/lib/i18n";
import type { Progress, Tally } from "@/lib/progress";
import { cn } from "@/lib/utils";

import { toneOf } from "../icon-tones";
import { share } from "./shared";

export function Gauge({ works, minutes }: { works: Tally; minutes: Tally }) {
  const { t } = useI18n();
  const size = 92;
  const c = size / 2;
  const r = 33;
  const length = 2 * Math.PI * r;
  const filled = share(works);
  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0 text-marquee" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          aria-hidden
          className="absolute inset-0 fill-none stroke-current"
        >
          <g>
            {Array.from({ length: 60 }, (_, i) => {
              const a = (i * 6 * Math.PI) / 180;
              const long = i % 5 === 0;
              const outer = r + 10;
              const inner = outer - (long ? 4 : 2);
              return (
                <line
                  key={i}
                  x1={c + Math.cos(a) * inner}
                  y1={c + Math.sin(a) * inner}
                  x2={c + Math.cos(a) * outer}
                  y2={c + Math.sin(a) * outer}
                  strokeOpacity={long ? 0.5 : 0.22}
                />
              );
            })}
          </g>
          <circle cx={c} cy={c} r={r} strokeOpacity={0.14} strokeWidth={5} />
          <circle
            cx={c}
            cy={c}
            r={r}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={`${length * filled} ${length}`}
            transform={`rotate(-90 ${c} ${c})`}
            className="transition-[stroke-dasharray] duration-700"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-xl font-medium text-foreground tabular-nums">
          {Math.round(filled * 100)}
          <span className="text-xs text-muted-foreground">%</span>
        </span>
      </div>
      <dl className="flex min-w-0 flex-col gap-1">
        <Readout label={t.homeWatchedOut} value={t.worksOf(works.watched, works.total)} />
        <Readout label={t.statTime} value={t.duration(minutes.watched)} />
        <Readout label={t.homeTimeLeft} value={t.duration(minutes.total - minutes.watched)} />
      </dl>
    </div>
  );
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <dt className="shrink-0 text-xs text-muted-foreground">{label}</dt>
      <dd className="font-mono text-xs font-medium whitespace-nowrap tabular-nums">{value}</dd>
    </div>
  );
}

// A subheading inside a readout, its icon in its tone.
function Subhead({ icon: Icon, children }: { icon: typeof Layers; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-xs text-muted-foreground">
      <Icon className="size-3 shrink-0" style={toneOf(Icon)} aria-hidden />
      {children}
    </p>
  );
}

// The MCU's phases in one bar: a segment each, lit as far as it's watched.
export function PhaseBars({ phases }: { phases: Progress["phases"] }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-2">
      <Subhead icon={Layers}>{t.byPhase}</Subhead>
      <ol className="grid grid-cols-6 gap-2">
        {phases.map((p) => (
          <li
            key={p.phase}
            aria-label={`${t.phase(p.phase)}: ${t.worksOf(p.watched, p.total)}`}
            className="flex min-w-0 flex-col gap-1"
          >
            <span aria-hidden className="h-2 overflow-hidden rounded-full bg-marquee/12">
              <span
                className="block h-full rounded-full bg-marquee transition-[width] duration-700"
                style={{ width: `${share(p) * 100}%` }}
              />
            </span>
            <span
              aria-hidden
              className="flex flex-col items-center font-mono text-xs/4 whitespace-nowrap tabular-nums"
            >
              <span className="text-marquee">{p.phase}</span>
              <span className="text-muted-foreground">
                {p.watched}/{p.total}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// Every franchise with something out in one bar, a segment each in its
// color as wide as its works, lit as far as it's watched; named beneath.
export function FranchiseBars({ franchises }: { franchises: Progress["franchises"] }) {
  const { t, franchiseLabel } = useI18n();
  return (
    <div className="flex flex-col gap-2">
      <Subhead icon={Library}>{t.byFranchise}</Subhead>
      <span aria-hidden className="flex h-2 gap-0.5">
        {franchises.map((f) => (
          <span
            key={f.franchise}
            className="relative min-w-1 overflow-hidden rounded-full"
            style={{ flexGrow: f.total }}
          >
            <span
              className={cn("absolute inset-0 opacity-20", FRANCHISE_META[f.franchise].colorClass)}
            />
            <span
              className={cn(
                "absolute inset-y-0 left-0 transition-[width] duration-700",
                FRANCHISE_META[f.franchise].colorClass,
              )}
              style={{ width: `${share(f) * 100}%` }}
            />
          </span>
        ))}
      </span>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
        {franchises.map((f) => (
          <li
            key={f.franchise}
            aria-label={`${franchiseLabel(f.franchise)}: ${t.worksOf(f.watched, f.total)}`}
            className="flex min-w-0 items-center gap-1 text-xs"
          >
            <span
              aria-hidden
              className={cn("size-2 rounded-full", FRANCHISE_META[f.franchise].colorClass)}
            />
            <span aria-hidden className="truncate text-foreground/80">
              {franchiseLabel(f.franchise)}
            </span>
            <span aria-hidden className="ml-auto font-mono text-muted-foreground tabular-nums">
              {f.watched}/{f.total}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function YearBars({ watched }: { watched: ReadonlySet<string> }) {
  const { t } = useI18n();
  const years = useMemo(() => {
    const byYear = new Map<number, WorkNode[]>();
    for (const work of WORKS) {
      const year = Number(releaseYear(work));
      byYear.set(year, [...(byYear.get(year) ?? []), work]);
    }
    const all = [...byYear.keys()];
    const first = Math.min(...all);
    const last = Math.max(...all);
    return Array.from({ length: last - first + 1 }, (_, i) => ({
      year: first + i,
      works: byYear.get(first + i) ?? [],
    }));
  }, []);
  const most = Math.max(...years.map((y) => y.works.length));
  return (
    <div className="flex h-20 shrink-0 flex-col gap-1 lg:h-auto lg:min-h-12 lg:flex-1 lg:shrink">
      <ol className="flex min-h-0 flex-1 items-end gap-px">
        {years.map(({ year, works }) => {
          const seen = works.filter((w) => watched.has(w.id)).length;
          const coming = works.filter((w) => isUpcoming(w)).length;
          return (
            <li
              key={year}
              title={`${year}: ${t.worksOf(seen, works.length)}`}
              className="flex h-full min-w-0 flex-1 flex-col justify-end"
            >
              <span
                className="flex w-full flex-col-reverse overflow-hidden rounded-t-xs"
                style={{ height: `${(works.length / most) * 100}%` }}
              >
                <span className="w-full bg-marquee" style={{ flexGrow: seen }} />
                <span
                  className="w-full bg-tint/15"
                  style={{ flexGrow: works.length - seen - coming }}
                />
                <span
                  className="w-full border border-dashed border-tint/25"
                  style={{ flexGrow: coming }}
                />
              </span>
            </li>
          );
        })}
      </ol>
      <div className="flex justify-between font-mono text-xs text-muted-foreground tabular-nums">
        <span>{years[0].year}</span>
        <span>{years[Math.floor(years.length / 2)].year}</span>
        <span>{years.at(-1)!.year}</span>
      </div>
    </div>
  );
}

const BY_FRANCHISE = (Object.keys(FRANCHISE_META) as Array<keyof typeof FRANCHISE_META>)
  .map((franchise) => ({
    franchise,
    works: WORKS.filter((w) => w.franchise === franchise).sort((a, b) =>
      a.releaseDate.localeCompare(b.releaseDate),
    ),
  }))
  .filter((group) => group.works.length > 0);

export function WorkCells({
  watched,
  onOpen,
}: {
  watched: ReadonlySet<string>;
  onOpen: (id: string) => void;
}) {
  const { titleOf, franchiseLabel } = useI18n();
  return (
    <div className="flex flex-col gap-2">
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(0.625rem,1fr))] gap-0.5">
        {BY_FRANCHISE.flatMap(({ franchise, works }) =>
          works.map((work) => {
            const seen = watched.has(work.id);
            const coming = isUpcoming(work);
            return (
              <li key={work.id} className="aspect-square">
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden
                  title={`${franchiseLabel(franchise)} · ${titleOf(work)}`}
                  onClick={() => onOpen(work.id)}
                  className={cn(
                    "block size-full rounded-xs transition-[opacity,transform] hover:scale-125 hover:opacity-100",
                    coming
                      ? "border border-dashed border-tint/30"
                      : cn(
                          FRANCHISE_META[franchise].colorClass,
                          seen ? "ring-1 ring-foreground/80" : "opacity-25",
                        ),
                  )}
                />
              </li>
            );
          }),
        )}
      </ol>
      <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
        {BY_FRANCHISE.map(({ franchise }) => (
          <li key={franchise} className="flex items-center gap-1">
            <span
              aria-hidden
              className={`size-2 rounded-full ${FRANCHISE_META[franchise].colorClass}`}
            />
            {franchiseLabel(franchise)}
          </li>
        ))}
      </ul>
    </div>
  );
}
