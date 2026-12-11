import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Earth, Library } from "lucide-react";
import { useRef } from "react";

import { MEDIA, type Medium } from "@/data/works";
import { GROUPS, PHASE_GROUP, PHASES, type GroupBy, type Grouping } from "@/lib/graph/groups";
import type { MediaFilter } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { BarTip } from "./fab";
import { MEDIUM_META } from "./medium-badge";

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}

export function Section({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-item bg-tint/3 p-3 ring-1 ring-tint/5">
      {children}
    </section>
  );
}

interface Option<T extends string> {
  value: T;
  label: string;
  icon?: typeof Earth;
  lang?: string;
}

// A switch: the choices side by side, the current one filled. Under a
// label in a panel; `inline`, unlabelled and sized to its choices, for the
// top bar, where its choices show their icons alone.
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  inline = false,
  labeled = false,
}: {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  inline?: boolean;
  // Inline, the choices named beside their icons rather than on hover.
  labeled?: boolean;
}) {
  const group = (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      // Pressing the current choice again would leave none; ignore it.
      onValueChange={(next: T[]) => next[0] && onChange(next[0])}
      className={cn(
        "gap-0.5 rounded-full bg-well p-0.5",
        inline ? "flex" : "grid auto-cols-fr grid-flow-col",
      )}
    >
      {options.map(({ value: option, label: optionLabel, icon: Icon, lang }) => {
        const toggle = (
          <Toggle key={option} value={option} lang={lang} className={PILL_CLASS}>
            {Icon && <Icon className="size-3.5 shrink-0" />}
            <span className={cn(inline && Icon && !labeled && "sr-only")}>{optionLabel}</span>
          </Toggle>
        );
        // Along the top bar the choices are icons, named on hover.
        return inline && Icon && !labeled ? (
          <BarTip key={option} label={optionLabel} side="bottom">
            {toggle}
          </BarTip>
        ) : (
          toggle
        );
      })}
    </ToggleGroup>
  );
  if (inline) return group;
  return (
    <div className="flex flex-col gap-1.5">
      <SectionLabel>{label}</SectionLabel>
      {group}
    </div>
  );
}

// On a switch's tinted track muted text falls short of 4.5:1, so the
// choices not taken are a shade darker.
export const PILL_CLASS =
  "flex min-h-8 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs whitespace-nowrap text-foreground/70 transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee data-pressed:bg-tint/15 data-pressed:text-foreground";

export function MediaToggles({
  media,
  onChange,
}: {
  media: MediaFilter;
  onChange: (media: MediaFilter) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-1.5">
      <SectionLabel>{t.media}</SectionLabel>
      <ToggleGroup
        multiple
        aria-label={t.media}
        value={[...media]}
        onValueChange={(next: Medium[]) => {
          if (next.length > 0) onChange(MEDIA.filter((medium) => next.includes(medium)));
        }}
        className="grid auto-cols-fr grid-flow-col gap-0.5 rounded-full bg-well p-0.5"
      >
        {MEDIA.map((medium) => {
          const { label, icon: Icon } = MEDIUM_META[medium];
          return (
            <Toggle
              key={medium}
              value={medium}
              disabled={media.length === 1 && media[0] === medium}
              className={`${PILL_CLASS} disabled:cursor-default`}
            >
              <Icon className="size-3.5 shrink-0" />
              {t[label]}
            </Toggle>
          );
        })}
      </ToggleGroup>
    </div>
  );
}

const LONG_PRESS_MS = 450;

export function GroupChips({
  grouping,
  onVisibleChange,
}: {
  grouping: Grouping;
  onVisibleChange: (visible: Set<string>) => void;
}) {
  const { t, groupLabel } = useI18n();
  const groups = GROUPS[grouping.by];
  const pressTimer = useRef<number | undefined>(undefined);
  const longPressed = useRef(false);

  const showOnly = (key: string) => onVisibleChange(new Set([key]));
  const toggle = (key: string) => {
    const visible = new Set(grouping.visible);
    if (visible.has(key)) visible.delete(key);
    else visible.add(key);
    onVisibleChange(visible);
  };
  const cancelPress = () => window.clearTimeout(pressTimer.current);

  const allShown = grouping.visible.size === groups.length;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <SectionLabel>
          {t.show}{" "}
          <span className="tabular-nums">
            {t.groupsShown(grouping.visible.size, groups.length)}
          </span>
        </SectionLabel>
        <button
          type="button"
          disabled={allShown}
          onClick={() => onVisibleChange(new Set(groups.map((g) => g.key)))}
          className="rounded-full px-2 py-0.5 text-xs text-marquee hover:bg-tint/5 disabled:pointer-events-none disabled:opacity-40"
        >
          {t.showAll}
        </button>
      </div>
      <div className="flex max-h-60 flex-wrap gap-1 overflow-y-auto">
        {groups.map(({ key, colorClass }) => {
          const shown = grouping.visible.has(key);
          const label = groupLabel(grouping.by, key);
          return (
            <button
              key={key}
              type="button"
              aria-pressed={shown}
              aria-label={label}
              title={label}
              disabled={shown && grouping.visible.size === 1}
              onPointerDown={() => {
                longPressed.current = false;
                pressTimer.current = window.setTimeout(() => {
                  longPressed.current = true;
                  showOnly(key);
                }, LONG_PRESS_MS);
              }}
              onPointerUp={cancelPress}
              onPointerLeave={cancelPress}
              onContextMenu={(event) => {
                event.preventDefault();
                cancelPress();
                showOnly(key);
              }}
              onClick={() => {
                if (!longPressed.current) toggle(key);
              }}
              className={cn(
                "flex min-h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs tabular-nums transition-colors select-none focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none disabled:cursor-default",
                shown
                  ? "border-tint/15 bg-tint/10 text-foreground hover:bg-tint/15"
                  : "border-dashed border-tint/15 text-muted-foreground/70 hover:border-tint/30 hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "size-2 shrink-0 rounded-full transition-opacity",
                  colorClass,
                  !shown && "opacity-30",
                )}
              />
              {/* Earth numbers alone; the section already says they're Earths. */}
              {grouping.by === "earth" && key !== "multiverse" ? key : label}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">{t.showOnlyHint}</p>
    </div>
  );
}

export function FilterSection({
  media,
  onMediaChange,
  grouping,
  onVisibleChange,
  onPhasesChange,
  onGroupByChange,
}: {
  media: MediaFilter;
  onMediaChange: (media: MediaFilter) => void;
  grouping: Grouping;
  onVisibleChange: (visible: Set<string>) => void;
  onPhasesChange: (phases: ReadonlySet<number>) => void;
  onGroupByChange: (by: GroupBy) => void;
}) {
  const { t } = useI18n();
  return (
    <Section>
      <MediaToggles media={media} onChange={onMediaChange} />
      <Segmented<GroupBy>
        label={t.groupBy}
        value={grouping.by}
        onChange={onGroupByChange}
        options={[
          { value: "franchise", label: t.franchise, icon: Library },
          { value: "earth", label: t.earth, icon: Earth },
        ]}
      />
      <GroupChips grouping={grouping} onVisibleChange={onVisibleChange} />
      {grouping.visible.has(PHASE_GROUP[grouping.by]) && (
        <PhaseChips phases={grouping.phases} onChange={onPhasesChange} />
      )}
    </Section>
  );
}

export function FilterDot() {
  return (
    <span className="absolute top-0.5 right-0.5 size-2 rounded-full bg-marquee ring-2 ring-card" />
  );
}

// The MCU's phases, each on or off, while the MCU is on screen. All on is
// no filter; the last one on stays.
function PhaseChips({
  phases,
  onChange,
}: {
  phases: ReadonlySet<number> | undefined;
  onChange: (phases: ReadonlySet<number>) => void;
}) {
  const { t } = useI18n();
  const shown = phases ?? new Set(PHASES);
  const toggle = (phase: number) => {
    const next = new Set(shown);
    if (next.has(phase)) next.delete(phase);
    else next.add(phase);
    onChange(next);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <SectionLabel>
          {t.mcuPhases}{" "}
          <span className="tabular-nums">{t.groupsShown(shown.size, PHASES.length)}</span>
        </SectionLabel>
        <button
          type="button"
          disabled={!phases}
          aria-label={t.showAllPhases}
          onClick={() => onChange(new Set(PHASES))}
          className="rounded-full px-2 py-0.5 text-xs text-marquee hover:bg-tint/5 disabled:pointer-events-none disabled:opacity-40"
        >
          {t.showAll}
        </button>
      </div>
      <div className="flex flex-wrap gap-1">
        {PHASES.map((phase) => {
          const on = shown.has(phase);
          return (
            <button
              key={phase}
              type="button"
              aria-pressed={on}
              disabled={on && shown.size === 1}
              onClick={() => toggle(phase)}
              className={cn(
                "flex min-h-7 items-center rounded-full border px-2.5 text-xs tabular-nums transition-colors select-none focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none disabled:cursor-default",
                on
                  ? "border-tint/15 bg-tint/10 text-foreground hover:bg-tint/15"
                  : "border-dashed border-tint/15 text-muted-foreground/70 hover:border-tint/30 hover:text-foreground",
              )}
            >
              {t.phase(phase)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
