import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// While a screen (or its globe) loads: a ring of the hologram's light
// turning, and a word saying so, in place of an empty ground. Reduced
// motion keeps the ring still.
export function ScreenLoader({ className, fill = true }: { className?: string; fill?: boolean }) {
  const { t } = useI18n();
  return (
    <output
      className={cn(
        "pointer-events-none flex flex-col items-center justify-center gap-3 text-marquee",
        fill && "absolute inset-0 hud-ground",
        className,
      )}
    >
      <svg
        width="56"
        height="56"
        viewBox="0 0 56 56"
        aria-hidden
        className="animation-duration-[1.4s] motion-safe:animate-spin"
      >
        <circle
          cx="28"
          cy="28"
          r="22"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.15"
          strokeWidth="3"
        />
        <path
          d="M28 6a22 22 0 0 1 22 22"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          className="drop-shadow-[0_0_6px_var(--marquee)]"
        />
      </svg>
      <span className="font-mono text-xs tracking-wider text-muted-foreground">{t.loading}</span>
    </output>
  );
}
