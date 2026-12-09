import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// While a screen (or its globe) loads: the boot screen's own picture, a
// timeline drawn across, its works lighting in order and branches leaving
// them, so moving between screens looks like starting the app. Its rules
// live in index.html on .tva-loader, inline there for the boot screen; the
// drawing is kept the same as the boot screen's markup.
export function ScreenLoader({ className, fill = true }: { className?: string; fill?: boolean }) {
  const { t } = useI18n();
  return (
    <output
      className={cn(
        "tva-loader pointer-events-none flex flex-col items-center justify-center gap-4.5 font-mono text-xs text-marquee",
        fill && "absolute inset-0 hud-ground",
        className,
      )}
    >
      <svg viewBox="0 0 320 120" aria-hidden fill="none" stroke="currentColor">
        <path className="axis" d="M10 60H310" strokeWidth="2" strokeLinecap="round" />
        <path
          className="branch"
          d="M80 60C100 60 104 28 128 28H150"
          strokeWidth="1.5"
          style={{ animationDelay: "0.4s" }}
        />
        <path
          className="branch"
          d="M160 60C180 60 184 94 208 94H230"
          strokeWidth="1.5"
          style={{ animationDelay: "1.3s" }}
        />
        <path
          className="branch"
          d="M240 60C260 60 264 30 288 30H310"
          strokeWidth="1.5"
          style={{ animationDelay: "2.2s" }}
        />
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
