import { CircleHelp, Cog, Ellipsis, Info } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useI18n } from "@/lib/i18n";
import { useOverlay } from "@/lib/overlay";

import { BarTip, RowTip, SIDEBAR_LABEL, SIDEBAR_ROW, type TipSide } from "./fab";
import { toneOf } from "./icon-tones";

// The app's own pages: how to use it, its settings, and about it.
export type AppPage = "help" | "settings" | "about";

const ITEMS = [
  { page: "help", icon: CircleHelp, label: "howToUse" },
  { page: "settings", icon: Cog, label: "menuSettings" },
  { page: "about", icon: Info, label: "about" },
] as const;

interface Props {
  // The page shown now, marked in the menu.
  current: string;
  onOpen: (page: AppPage) => void;
  // Where the panel opens: above the bottom bar, or left of the side one.
  side: "top" | "left";
  // Where its name shows on hover.
  tip: TipSide;
  // In the sidebar: the pages as rows at its foot, with no panel at all.
  row?: boolean;
  // In the folded sidebar: the icons alone, each named on hover.
  collapsed?: boolean;
}

export function SettingsMenu({
  current,
  onOpen,
  side,
  tip,
  row = false,
  collapsed = false,
}: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useOverlay("menu");
  const items = ITEMS.map(({ page, icon: Icon, label }) => (
    <RowTip key={page} label={t[label]} show={row && collapsed}>
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          onOpen(page);
        }}
        aria-current={current === page ? "page" : undefined}
        className={SIDEBAR_ROW}
      >
        <Icon className="size-4 shrink-0" style={toneOf(Icon)} aria-hidden />
        <span className={row ? SIDEBAR_LABEL : undefined}>{t[label]}</span>
      </button>
    </RowTip>
  ));
  if (row)
    return (
      <nav aria-label={t.menu} className="flex flex-col gap-0.5">
        {items}
      </nav>
    );
  return (
    <BarTip label={t.menu} side={tip}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={<Button variant="ghost" size="icon" className="relative" aria-label={t.menu} />}
        >
          <Ellipsis className="size-4" />
        </PopoverTrigger>
        <PopoverContent
          side={side}
          align={side === "left" ? "start" : "end"}
          sideOffset={14}
          className="w-56 p-2"
        >
          <nav aria-label={t.menu} className="flex flex-col gap-0.5">
            {items}
          </nav>
        </PopoverContent>
      </Popover>
    </BarTip>
  );
}
