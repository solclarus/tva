import { Check, Download, Image as ImageIcon, Share } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { WorkNode } from "@/data/works";
import { useI18n } from "@/lib/i18n";
import { useOverlay } from "@/lib/overlay";
import type { Progress } from "@/lib/progress";
import { type ImageFormat, progressImage } from "@/lib/progress-image";
import { shareName } from "@/lib/share-name";
import { cn } from "@/lib/utils";
import { toggleWatched, useWatched } from "@/lib/watched";

// A post on X with the text, the link and the hashtags filled in.
export function xPostUrl(text: string, url: string, hashtags: string): string {
  const params = new URLSearchParams({ text, url, hashtags });
  return `https://x.com/intent/post?${params}`;
}

// X's mark, which lucide doesn't carry.
function XMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.18l-4.84-6.33L5.44 21H2.37l7.17-8.19L2 3h6.34l4.37 5.78L17.75 3Zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43Z" />
    </svg>
  );
}

const SHARE_ACTION =
  "inline-flex h-9 items-center gap-2 rounded-full border border-tint/10 bg-tint/5 px-4 text-xs transition-colors max-sm:w-11 max-sm:justify-center max-sm:px-0 hover:bg-tint/10 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none";

export const ICON_BUTTON =
  "rounded-full p-1 text-muted-foreground transition-colors hover:bg-tint/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none";

// Shares the viewer's progress as a picture (see progress-image.ts), wide
// for X and link previews or tall for an Instagram story, with a line of
// text and the site's address. A preview opens first to pick the shape;
// where the device can, the share sheet takes it from there.
export function ShareProgress({
  progress,
  prominent = false,
}: {
  progress: Progress;
  // A named, lit button (the records page), rather than an icon.
  prominent?: boolean;
}) {
  const { t, locale, franchiseLabel } = useI18n();
  const [open, setOpen] = useOverlay("share");
  const [format, setFormat] = useState<ImageFormat>("wide");
  const [image, setImage] = useState<{
    file: File;
    url: string;
    format: ImageFormat;
    // Whether this device's share sheet takes the picture.
    sheet: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  // Only the shape asked for last is shown, however the drawing finishes.
  const asked = useRef<ImageFormat>(format);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  // The preview's object URL lives as long as the preview.
  useEffect(() => {
    if (!image) return;
    return () => URL.revokeObjectURL(image.url);
  }, [image]);

  const { works, minutes } = progress;
  const percent = works.total > 0 ? Math.round((works.watched / works.total) * 100) : 0;
  // The viewer's language, so the link unfurls in it (see page-meta.ts).
  const site = `${location.origin}/${locale}`;
  const text = t.progressShareText(
    works.watched,
    works.total,
    percent,
    t.duration(minutes.watched),
  );

  const draw = async (next: ImageFormat) => {
    asked.current = next;
    setFormat(next);
    const blob = await progressImage({
      progress,
      t,
      franchiseLabel,
      name: shareName(),
      format: next,
    });
    if (asked.current !== next) return;
    const name = next === "story" ? "tva-progress-story.png" : "tva-progress.png";
    const file = new File([blob], name, { type: "image/png" });
    setImage({
      file,
      url: URL.createObjectURL(blob),
      format: next,
      sheet: navigator.canShare?.({ files: [file] }) ?? false,
    });
  };

  const share = () => {
    setOpen(true);
    void draw(format);
  };

  const shareSheet = async () => {
    if (!image) return;
    // Dismissing the sheet rejects; nothing to do then.
    await navigator.share({ files: [image.file], text, url: site }).catch(() => {});
  };
  const copyImage = async () => {
    if (!image) return;
    await navigator.clipboard.write([new ClipboardItem({ "image/png": image.file })]);
    setCopied(true);
  };

  const ready = image?.format === format ? image : null;
  const action = SHARE_ACTION;
  return (
    <>
      {prominent ? (
        <button
          type="button"
          onClick={share}
          aria-label={t.shareProgress}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-marquee px-5 text-xs font-semibold text-background transition-colors hover:bg-marquee/90 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
        >
          <Share className="size-4" aria-hidden />
          {t.share}
        </button>
      ) : (
        <button type="button" onClick={share} className={ICON_BUTTON} aria-label={t.shareProgress}>
          <Share className="size-4" />
        </button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={t.close} className="max-w-2xl">
          <DialogTitle>{t.shareProgress}</DialogTitle>
          <fieldset
            aria-label={t.imageShape}
            className="mt-4 inline-flex self-start rounded-full border border-tint/10 bg-tint/5 p-0.5 text-xs"
          >
            {(["wide", "story"] as const).map((shape) => (
              <button
                key={shape}
                type="button"
                aria-pressed={format === shape}
                onClick={() => void draw(shape)}
                className="rounded-full px-3 py-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-pressed:bg-tint/12 aria-pressed:text-foreground"
              >
                {shape === "wide" ? t.shapeWide : t.shapeStory}
              </button>
            ))}
          </fieldset>
          {/* Held at the picture's shape while it's drawn, so nothing jumps. */}
          <div
            className={cn(
              "mt-3 overflow-hidden rounded-item ring-1 ring-tint/10",
              format === "wide"
                ? "aspect-1200/630 w-full"
                : "mx-auto aspect-9/16 h-[min(55dvh,36rem)]",
            )}
          >
            {ready && <img src={ready.url} alt={text} className="size-full" />}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">{text}</p>
          {/* On a phone the actions fit a row as icons, still named for screen readers. */}
          <div className="mt-4 flex flex-wrap gap-2">
            {ready?.sheet && (
              <button type="button" onClick={shareSheet} className={action}>
                <Share className="size-4" aria-hidden />
                <span className="max-sm:sr-only">{t.share}</span>
              </button>
            )}
            {/* X takes no picture from a link: save or copy it to attach. */}
            <a
              href={xPostUrl(text, site, t.shareHashtags)}
              target="_blank"
              rel="noopener noreferrer"
              className={action}
            >
              <XMark className="size-4" />
              <span className="max-sm:sr-only">{t.postOnX}</span>
            </a>
            <a href={ready?.url} download={ready?.file.name} className={action}>
              <Download className="size-4" aria-hidden />
              <span className="max-sm:sr-only">{t.saveImage}</span>
            </a>
            {"ClipboardItem" in window && (
              <button type="button" onClick={copyImage} className={action}>
                {copied ? (
                  <Check className="size-4 text-marquee" aria-hidden />
                ) : (
                  <ImageIcon className="size-4" aria-hidden />
                )}
                <span className="max-sm:sr-only">{t.copyImage}</span>
              </button>
            )}
          </div>
          <output className="sr-only">{copied ? t.copied : ""}</output>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Marks the card's work as watched, or not: an eye, lit when on, named
// where the card has room (see below).
export function WatchedToggle({
  work,
  labeled = false,
  shrinks = false,
  onToggled,
}: {
  work: WorkNode;
  labeled?: boolean;
  // Named only while its @container is wide enough, else the status alone.
  shrinks?: boolean;
  // Told after a switch, as home's next work is, to offer an undo.
  onToggled?: (watched: boolean) => void;
}) {
  const { t, titleOf } = useI18n();
  const watched = useWatched().has(work.id);
  return (
    <button
      type="button"
      onClick={() => {
        toggleWatched(work.id);
        onToggled?.(!watched);
      }}
      aria-pressed={watched}
      aria-label={t.markWatched(titleOf(work))}
      title={t.watched}
      // A status, as in an issue tracker: an empty dashed circle, or the
      // watched check, named beside it where there's room.
      className={cn(
        "inline-flex h-7 shrink-0 items-center justify-center gap-2 rounded-item border border-tint/12 text-xs text-muted-foreground transition-colors hover:border-tint/25 hover:bg-tint/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-pressed:text-foreground",
        labeled ? "pr-3 pl-2" : "w-7",
        labeled && shrinks && "@max-[15rem]:w-7 @max-[15rem]:px-0",
      )}
    >
      <WatchedStatus watched={watched} />
      {labeled && (
        <span aria-hidden className={cn(shrinks && "@max-[15rem]:hidden")}>
          {t.watched}
        </span>
      )}
    </button>
  );
}

// The watched status, changing with a little motion: marked, the circle
// fills from its middle, the check draws itself and a ring of light spreads
// and fades; unmarked, the dashed circle turns back in. Nothing moves on
// first showing, nor with reduced motion.
export function WatchedStatus({
  watched,
  className = "size-4",
}: {
  watched: boolean;
  /** Size, to suit where it stands (a row's end, a tile's year). */
  className?: string;
}) {
  return (
    <span className={cn("relative grid shrink-0 place-items-center", className)}>
      <AnimatePresence initial={false} mode="popLayout">
        {watched ? (
          <m.svg
            key="on"
            aria-hidden
            viewBox="0 0 14 14"
            className="col-start-1 row-start-1 size-full overflow-visible text-marquee"
            exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.12 } }}
          >
            <m.circle
              cx="7"
              cy="7"
              r="7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              initial={{ scale: 1, opacity: 0.8 }}
              animate={{ scale: 2.1, opacity: 0 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
              style={{ transformOrigin: "7px 7px" }}
            />
            <m.circle
              cx="7"
              cy="7"
              r="7"
              fill="currentColor"
              initial={{ scale: 0.3 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 520, damping: 22 }}
              style={{ transformOrigin: "7px 7px" }}
            />
            <m.path
              d="M4.2 7.2 6.1 9 9.9 5"
              fill="none"
              stroke="var(--background)"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 0.08, duration: 0.22, ease: "easeOut" }}
            />
          </m.svg>
        ) : (
          <m.svg
            key="off"
            aria-hidden
            viewBox="0 0 14 14"
            className="col-start-1 row-start-1 size-full"
            initial={{ opacity: 0, rotate: -90, scale: 0.7 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ type: "spring", stiffness: 380, damping: 24 }}
          >
            <circle
              cx="7"
              cy="7"
              r="6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="2.4 2.1"
            />
          </m.svg>
        )}
      </AnimatePresence>
    </span>
  );
}
