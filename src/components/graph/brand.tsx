import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// The app's name, so a first look knows where it is: the mark and TVA, and
// on home what it is in a line.
export function Brand({
  tagline = false,
  markOnly = false,
  className,
}: {
  tagline?: boolean;
  // The mark alone, in the folded sidebar.
  markOnly?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <Mark className="size-7" />
      <span className={cn("flex flex-col leading-tight", markOnly && "sr-only")}>
        <span className="font-mono text-xs font-semibold tracking-wider text-foreground">TVA</span>
        {tagline && <span className="text-xs text-muted-foreground">{t.brandTagline}</span>}
      </span>
    </span>
  );
}

// The mark, its small arc in the page's ink: light on dark, dark on light.
export function Mark({ className }: { className?: string }) {
  return (
    <>
      <img src="/mark.svg" alt="" className={cn("in-[.light]:hidden", className)} />
      <img src="/mark-light.svg" alt="" className={cn("hidden in-[.light]:block", className)} />
    </>
  );
}
