import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// The app's name, so a first look knows where it is: the mark and TVA, and
// on home what it is in a line.
export function Brand({ tagline = false, className }: { tagline?: boolean; className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <img src="./favicon-dark.svg" alt="" width={28} height={28} className="size-7 rounded-md" />
      <span className="flex flex-col leading-tight">
        <span className="font-mono text-sm font-semibold tracking-wider text-foreground">TVA</span>
        {tagline && <span className="text-xs text-muted-foreground">{t.brandTagline}</span>}
      </span>
    </span>
  );
}
