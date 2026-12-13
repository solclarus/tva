import { UserRound, ChartColumnBig, Eye, Info, Languages, Map } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { CHARACTERS } from "@/data/characters";
import { ROUTES } from "@/data/routes";
import { FRANCHISE_META, type WorkNode } from "@/data/works";
import type { ViewMode } from "@/lib/graph/layout";
import { WORK_BY_ID } from "@/lib/graph/relations";
import { LOCALE_NAMES, useI18n, type Locale } from "@/lib/i18n";
import { useNodeArt } from "@/lib/node-art";
import { openOverlay, toggleOverlay, useOverlay } from "@/lib/overlay";
import { searchWorks } from "@/lib/search";
import type { Display } from "@/lib/url-state";
import { cn } from "@/lib/utils";
import { toggleWatched, useWatched } from "@/lib/watched";

import { ICON } from "./icons";
import { Poster } from "./poster";
import {
  ARTS,
  isWorksDisplay,
  LAYOUTS,
  ordersFor,
  viewOf,
  VIEWS,
  type DisplayTarget,
} from "./views";

interface Props {
  selectedId: string | null;
  display: Display;
  onDisplayChange: (display: DisplayTarget) => void;
  mode: ViewMode;
  onModeChange: (mode: ViewMode) => void;
  onProgressOpen: () => void;
  onRouteOpen: (id: string) => void;
  onCharacterOpen: (id: string) => void;
  onAbout: () => void;
  onSearchSelect: (id: string) => void;
}

// The palette's groups, in the order they're listed; each headed by its name.
type GroupKey =
  | "works"
  | "characters"
  | "selected"
  | "go"
  | "layout"
  | "order"
  | "routes"
  | "art"
  | "language";
const GROUP_ORDER: GroupKey[] = [
  "works",
  "characters",
  "selected",
  "go",
  "layout",
  "order",
  "routes",
  "art",
  "language",
];

interface Item {
  key: string;
  group: GroupKey;
  label: string;
  icon?: typeof Map;
  work?: WorkNode;
  // On now (a current setting): marked in the light.
  current?: boolean;
  keywords?: string;
  run: () => void;
}

const normalize = (text: string) => text.normalize("NFKC").toLowerCase();

export function CommandPalette(props: Props) {
  const { t, titleOf, locale, setLocale } = useI18n();
  const [art, setArt] = useNodeArt();
  const watched = useWatched();
  const [open, setOpen] = useOverlay("palette");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const typing =
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName));
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggleOverlay("palette");
      } else if (event.key === "/" && !typing) {
        event.preventDefault();
        openOverlay("palette");
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Each opening starts afresh.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setQuery("");
      setActive(0);
    }
  }

  const selected = props.selectedId ? WORK_BY_ID.get(props.selectedId) : undefined;
  const commands: Item[] = [
    ...(selected
      ? [
          {
            key: "watched",
            group: "selected" as const,
            label: t.paletteMarkWatched,
            icon: Eye,
            current: watched.has(selected.id),
            keywords: "watched 観た",
            run: () => toggleWatched(selected.id),
          },
        ]
      : []),
    // Where to look, as in the View menu; then the works' layout and order,
    // which open the works from anywhere else.
    ...VIEWS.map(({ value, label, icon }) => ({
      key: `view-${value}`,
      group: "go" as const,
      label: t[label],
      icon,
      current: viewOf(props.display) === value,
      keywords: "view show home works characters places 見せ方 表示 ホーム 作品 キャラクター 舞台",
      run: () => props.onDisplayChange(value),
    })),
    ...LAYOUTS.map(({ value, label, icon }) => ({
      key: `layout-${value}`,
      group: "layout" as const,
      label: t[label],
      icon,
      current: props.display === value,
      keywords: "layout map list connections レイアウト 表示形式 マップ リスト つながり",
      run: () => props.onDisplayChange(value),
    })),
    ...ordersFor(props.display).map(({ value, label, icon }) => ({
      key: `mode-${value}`,
      group: "order" as const,
      label: t[label],
      icon,
      current: isWorksDisplay(props.display) && props.mode === value,
      keywords:
        "order recommended connections release timeline chronology calendar 並び順 おすすめ つながり 公開 公開日 時系列",
      run: () => {
        props.onModeChange(value);
        if (!isWorksDisplay(props.display)) props.onDisplayChange("works");
      },
    })),
    ...ARTS.map(({ value, label, icon }) => ({
      key: `art-${value}`,
      group: "art" as const,
      label: t[label],
      icon,
      current: art === value,
      keywords: "posters titles logos ポスター タイトル",
      run: () => setArt(value),
    })),
    ...(["en", "ja"] as Locale[]).map((value) => ({
      key: `locale-${value}`,
      group: "language" as const,
      label: LOCALE_NAMES[value],
      icon: Languages,
      current: locale === value,
      keywords: "language english japanese 言語 英語 日本語",
      run: () => setLocale(value),
    })),
    ...ROUTES.map((route) => ({
      key: `route-${route.id}`,
      group: "routes" as const,
      label: locale === "ja" ? route.titleJa : route.title,
      icon: ICON.route,
      keywords: "route routes ルート 視聴ルート",
      run: () => props.onRouteOpen(route.id),
    })),
    {
      key: "progress",
      group: "go",
      label: t.progress,
      icon: ChartColumnBig,
      keywords: "progress watching stats 視聴 記録 統計",
      run: props.onProgressOpen,
    },
    {
      key: "about",
      group: "go",
      label: t.about,
      icon: Info,
      keywords: "about tmdb このサイトについて",
      run: props.onAbout,
    },
  ];

  const heading: Record<GroupKey, string> = {
    works: t.displayWorks,
    characters: t.characters,
    selected: selected ? titleOf(selected) : "",
    go: t.paletteGoTo,
    layout: t.layoutLabel,
    order: t.orderLabel,
    routes: t.routes,
    art: t.nodeArt,
    language: t.language,
  };
  const q = normalize(query.trim());
  // Commands whose name matches come before those found by a keyword.
  const shownCommands = q
    ? [
        ...commands.filter((c) => normalize(c.label).includes(q)),
        ...commands.filter(
          (c) =>
            !normalize(c.label).includes(q) &&
            normalize(`${heading[c.group]} ${c.keywords ?? ""}`).includes(q),
        ),
      ]
    : commands;
  const works: Item[] = searchWorks(query).map((work) => ({
    key: `work-${work.id}`,
    group: "works",
    label: titleOf(work),
    work,
    run: () => props.onSearchSelect(work.id),
  }));
  // Characters only once something is typed, by either name or an actor's:
  // there are too many to list.
  const characters: Item[] = q
    ? CHARACTERS.filter((c) =>
        normalize([c.name, c.nameJa, ...c.actors].join(" ")).includes(q),
      ).map((c) => ({
        key: `character-${c.id}`,
        group: "characters" as const,
        label: locale === "ja" ? c.nameJa : c.name,
        icon: UserRound,
        run: () => props.onCharacterOpen(c.id),
      }))
    : [];
  // Grouped, works first once something is typed (that's mostly what's
  // looked for); within a group, names that match before keywords.
  const found = q ? [...works, ...characters, ...shownCommands] : shownCommands;
  const groups = GROUP_ORDER.map((group) => ({
    group,
    items: found.filter((item) => item.group === group),
  })).filter((g) => g.items.length > 0);
  const items = groups.flatMap((g) => g.items);
  const index = Math.min(active, Math.max(0, items.length - 1));

  const run = (item: Item | undefined) => {
    if (!item) return;
    setOpen(false);
    item.run();
  };

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${index}"]`)?.scrollIntoView({ block: "nearest" });
  }, [index]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        closeLabel={t.close}
        initialFocus={inputRef}
        className="top-[20vh] max-w-xl translate-y-0 p-0"
      >
        <DialogTitle className="sr-only">{t.palette}</DialogTitle>
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              setActive((index + step + items.length) % Math.max(1, items.length));
            } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              run(items[index]);
            }
          }}
          role="combobox"
          aria-expanded
          aria-controls="palette-list"
          aria-activedescendant={items[index] ? `palette-${items[index].key}` : undefined}
          placeholder={t.palettePlaceholder}
          className="h-14 w-full border-b border-tint/10 bg-transparent pr-12 pl-5 text-base outline-none placeholder:text-muted-foreground"
        />
        {/* The WAI-ARIA combobox pattern: the input keeps focus and moves the
            active option with aria-activedescendant, so the options take
            clicks but no keys of their own. */}
        {/* oxlint-disable jsx-a11y/no-noninteractive-element-to-interactive-role, jsx-a11y/prefer-tag-over-role, jsx-a11y/click-events-have-key-events */}
        <div
          ref={listRef}
          id="palette-list"
          role="listbox"
          aria-label={t.palette}
          className="max-h-[50vh] overflow-y-auto p-2"
        >
          {items.length === 0 && (
            <p className="px-3 py-2 text-xs text-muted-foreground">{t.noMatches}</p>
          )}
          {groups.map(({ group, items: groupItems }) => (
            <div
              key={group}
              role="group"
              aria-labelledby={`palette-group-${group}`}
              className="not-first:mt-2"
            >
              <div
                id={`palette-group-${group}`}
                role="presentation"
                className="truncate px-3 py-1 text-[0.6875rem] font-medium text-muted-foreground"
              >
                {heading[group]}
              </div>
              {groupItems.map((item) => {
                const i = items.indexOf(item);
                return (
                  <div
                    key={item.key}
                    id={`palette-${item.key}`}
                    data-index={i}
                    role="option"
                    tabIndex={-1}
                    aria-selected={i === index}
                    onMouseMove={() => setActive(i)}
                    onClick={() => run(item)}
                    className={cn(
                      "flex items-center gap-3 rounded-item px-3 py-2 text-xs",
                      i === index && "bg-accent",
                      item.current && "text-marquee",
                    )}
                  >
                    {item.work ? (
                      <span className="relative block h-9 w-6 shrink-0 overflow-hidden rounded-thumb bg-muted">
                        <Poster work={item.work} compact />
                      </span>
                    ) : (
                      item.icon && <item.icon className="size-4 shrink-0 opacity-80" aria-hidden />
                    )}
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.work && (
                      <span
                        className={`size-2 shrink-0 rounded-full ${FRANCHISE_META[item.work.franchise].colorClass}`}
                        aria-hidden
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {/* oxlint-enable jsx-a11y/no-noninteractive-element-to-interactive-role, jsx-a11y/prefer-tag-over-role, jsx-a11y/click-events-have-key-events */}
      </DialogContent>
    </Dialog>
  );
}
