import * as m from "motion/react-m";

import { cn } from "@/lib/utils";

export function FabBar({
  from,
  className,
  children,
}: {
  from: "top" | "bottom";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <m.div
      initial={{ y: from === "top" ? -60 : 60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={cn("flex items-center gap-1 rounded-full hud-glass p-2", className)}
    >
      {children}
    </m.div>
  );
}

// The bar's buttons carry their names: under the icon where the buttons
// stand in a row or a column of their own, beside it along the top bar.
export type BarLabel = "stack" | "inline";

export function barButtonClass(label: BarLabel): string {
  return label === "stack"
    ? "h-auto w-14 flex-col gap-1 px-1 py-1.5 text-[10px] leading-none font-normal"
    : "h-8 w-auto gap-1.5 px-3 text-xs font-normal";
}

export function FabDivider({ vertical = false }: { vertical?: boolean }) {
  return (
    <div className={vertical ? "my-0.5 h-px w-5 bg-border/60" : "mx-0.5 h-5 w-px bg-border/60"} />
  );
}
