import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// While a screen (or its globe) loads: the boot screen's own picture, a
// timeline drawn across, its works lighting in order, so moving between
// screens looks like starting the app. Its rules live in index.html on
// .tva-loader, inline there for the boot screen; the drawing is kept the
// same as the boot screen's markup.
export function ScreenLoader({ className, fill = true }: { className?: string; fill?: boolean }) {
  const { t } = useI18n();
  return (
    <output
      className={cn(
        "tva-loader pointer-events-none flex flex-col items-center justify-center gap-4 font-mono text-xs text-marquee",
        fill && "absolute inset-0 hud-ground",
        className,
      )}
    >
      <svg viewBox="0 30 320 60" aria-hidden fill="none" stroke="currentColor">
        <path className="axis" d="M10 60H310" strokeWidth="2" strokeLinecap="round" />
        <g fill="#060d17" strokeWidth="2">
          {[40, 80, 120, 160, 200, 240, 280].map((cx, i) => (
            <circle
              key={cx}
              className="work"
              cx={cx}
              cy="60"
              r="5"
              style={{ animationDelay: `${i * 0.3}s` }}
            />
          ))}
        </g>
      </svg>
      <span className="name">TVA</span>
      <span className="sub">TIMELINE VIEWING ASSISTANT</span>
      <span className="status">{t.loading}</span>
    </output>
  );
}
