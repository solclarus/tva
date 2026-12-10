import { Check, Copy, Download, Image as ImageIcon, Link, Share } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { isUpcoming, type WorkNode } from "@/data/works";
import { metCharacters } from "@/lib/characters";
import { WORK_BY_ID } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { RECOMMENDED } from "@/lib/next-up";
import { useOverlay } from "@/lib/overlay";
import { visitedPlaces, type Progress } from "@/lib/progress";
import { progressImage } from "@/lib/progress-image";
import { cn } from "@/lib/utils";
import { setWatched, toggleWatched, useWatched } from "@/lib/watched";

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
  "inline-flex h-9 items-center gap-1.5 rounded-full border border-tint/10 bg-tint/5 px-3.5 text-sm transition-colors hover:bg-tint/10 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none";

export const ICON_BUTTON =
  "rounded-full p-1 text-muted-foreground transition-colors hover:bg-tint/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none";

// Shares the viewer's progress as a picture (see progress-image.ts) with a
// line of text and the site's address. Phones hand both to the share sheet;
// elsewhere a preview opens to save or copy them.
export function ShareProgress({
  progress,
  prominent = false,
}: {
  progress: Progress;
  // A named, lit button (the records page), rather than an icon.
  prominent?: boolean;
}) {
  const { t, locale } = useI18n();
  const watchedIds = useWatched();
  const [open, setOpen] = useOverlay("share");
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const [copied, setCopied] = useState<"image" | "text" | null>(null);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 2000);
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

  const share = async () => {
    // In the recommended order, then the rest by release: when each was
    // marked isn't a date worth showing.
    const watched = [
      ...RECOMMENDED.filter((w) => watchedIds.has(w.id)),
      ...[...watchedIds]
        .flatMap((id) => WORK_BY_ID.get(id) ?? [])
        .filter((w) => !RECOMMENDED.includes(w))
        .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate)),
    ];
    const next = RECOMMENDED.filter((w) => !watchedIds.has(w.id));
    const visited = visitedPlaces(watchedIds);
    const blob = await progressImage(
      progress,
      t,
      site,
      { watched, next },
      {
        characters: metCharacters(watchedIds).size,
        places: visited.earth.length + visited.space,
      },
    );
    const file = new File([blob], "tva-progress.png", { type: "image/png" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      // Dismissing the sheet rejects; nothing to do then.
      await navigator.share({ files: [file], text, url: site }).catch(() => {});
      return;
    }
    setImage({ blob, url: URL.createObjectURL(blob) });
    setOpen(true);
  };

  const copyImage = async () => {
    if (!image) return;
    await navigator.clipboard.write([new ClipboardItem({ "image/png": image.blob })]);
    setCopied("image");
  };
  const copyText = async () => {
    await navigator.clipboard.writeText(`${text} ${site}`);
    setCopied("text");
  };

  const action = SHARE_ACTION;
  return (
    <>
      {prominent ? (
        <button
          type="button"
          onClick={share}
          aria-label={t.shareProgress}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-marquee px-5 text-sm font-semibold text-background shadow-[0_0_24px_rgb(92_214_255/0.35)] transition-colors hover:bg-marquee/90 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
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
          {image && (
            <img
              src={image.url}
              alt={text}
              className="mt-4 aspect-1200/630 w-full rounded-item ring-1 ring-tint/10"
            />
          )}
          <p className="mt-3 text-sm text-muted-foreground">{text}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {/* X takes no picture from a link: save or copy it to attach. */}
            <a
              href={xPostUrl(text, site, t.shareHashtags)}
              target="_blank"
              rel="noopener noreferrer"
              className={action}
            >
              <XMark className="size-3.5" />
              {t.postOnX}
            </a>
            <a href={image?.url} download="tva-progress.png" className={action}>
              <Download className="size-4" aria-hidden />
              {t.saveImage}
            </a>
            <button type="button" onClick={copyImage} className={action}>
              {copied === "image" ? (
                <Check className="size-4 text-marquee" aria-hidden />
              ) : (
                <ImageIcon className="size-4" aria-hidden />
              )}
              {t.copyImage}
            </button>
            <button type="button" onClick={copyText} className={action}>
              {copied === "text" ? (
                <Check className="size-4 text-marquee" aria-hidden />
              ) : (
                <Copy className="size-4" aria-hidden />
              )}
              {t.copyText}
            </button>
          </div>
          <output className="sr-only">{copied ? t.copied : ""}</output>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Shares a work: the watch-first list it opens on, with a line saying how
// many come before. Phones hand it to the share sheet; elsewhere a small
// panel offers X or the link.
export function ShareWork({ work, before }: { work: WorkNode; before: number }) {
  const { t, titleOf, locale } = useI18n();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const params = new URLSearchParams({ work: work.id });
  if (before > 0) params.set("list", `before:${work.id}`);
  const url = `${location.origin}/${locale}/works?${params}`;
  const text = t.workShareText(titleOf(work), before);
  const tags = t.shareHashtags;

  const icon = <Share className="size-4" />;
  if (matchMedia("(pointer: coarse)").matches && "share" in navigator) {
    return (
      <button
        type="button"
        onClick={() => navigator.share({ text, url }).catch(() => {})}
        className={ICON_BUTTON}
        aria-label={t.shareWork(titleOf(work))}
        title={t.share}
      >
        {icon}
      </button>
    );
  }
  return (
    <Popover>
      <PopoverTrigger
        className={ICON_BUTTON}
        aria-label={t.shareWork(titleOf(work))}
        title={t.share}
      >
        {icon}
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={8}
        className="flex w-auto flex-col gap-2"
      >
        <a
          href={xPostUrl(text, url, tags)}
          target="_blank"
          rel="noopener noreferrer"
          className={SHARE_ACTION}
        >
          <XMark className="size-3.5" />
          {t.postOnX}
        </a>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
          className={SHARE_ACTION}
        >
          {copied ? (
            <Check className="size-4 text-marquee" aria-hidden />
          ) : (
            <Link className="size-4" aria-hidden />
          )}
          {copied ? t.copied : t.copyLink}
        </button>
      </PopoverContent>
    </Popover>
  );
}

// Marks the card's work as watched, or not: an eye, lit when on, named
// where the card has room (see below).
export function WatchedToggle({ work, labeled = false }: { work: WorkNode; labeled?: boolean }) {
  const { t, titleOf } = useI18n();
  const watched = useWatched().has(work.id);
  return (
    <button
      type="button"
      onClick={() => toggleWatched(work.id)}
      aria-pressed={watched}
      aria-label={t.markWatched(titleOf(work))}
      title={t.watched}
      // A status, as in an issue tracker: an empty dashed circle, or the
      // watched check, named beside it where there's room.
      className={cn(
        "inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-item border border-tint/12 text-[0.8125rem] text-muted-foreground transition-colors hover:border-tint/25 hover:bg-tint/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-pressed:text-foreground",
        labeled ? "pr-2.5 pl-2" : "w-7",
      )}
    >
      <WatchedStatus watched={watched} />
      {labeled && <span aria-hidden>{t.watched}</span>}
    </button>
  );
}

// The watched status, changing with a little motion: marked, the circle
// fills from its middle, the check draws itself and a ring of light spreads
// and fades; unmarked, the dashed circle turns back in. Nothing moves on
// first showing, nor with reduced motion.
function WatchedStatus({ watched }: { watched: boolean }) {
  return (
    <span className="relative grid size-3.5 shrink-0 place-items-center">
      <AnimatePresence initial={false} mode="popLayout">
        {watched ? (
          <m.svg
            key="on"
            aria-hidden
            viewBox="0 0 14 14"
            className="col-start-1 row-start-1 size-3.5 overflow-visible text-marquee"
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
            className="col-start-1 row-start-1 size-3.5"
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

// Marks a whole list watched, or (once it all is) unmarks it. Only what's
// out counts: a work still to come can't have been watched.
export function BulkWatched({ works }: { works: WorkNode[] }) {
  const { t } = useI18n();
  const watched = useWatched();
  const ids = works.filter((w) => !isUpcoming(w)).map((w) => w.id);
  if (ids.length === 0) return null;
  const all = ids.every((id) => watched.has(id));
  const text = all ? t.unmarkAll : t.markAll;
  return (
    <button
      type="button"
      onClick={() => setWatched(ids, !all)}
      className="shrink-0 rounded-full px-2 py-0.5 text-xs font-normal whitespace-nowrap text-muted-foreground transition-colors hover:bg-tint/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
    >
      {text}
    </button>
  );
}
