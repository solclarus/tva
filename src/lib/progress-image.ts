import { FRANCHISE_META, type Franchise } from "@/data/works";
import type { Messages } from "@/lib/i18n";
import type { Progress } from "@/lib/progress";

// Your watching as a picture to share, in the app's hologram colors: the
// figures, then every franchise a row with its bar in its color. Wide is the
// size link previews and X use; story is Instagram's 9:16.
export type ImageFormat = "wide" | "story";
export const IMAGE_SIZE: Record<ImageFormat, { width: number; height: number }> = {
  wide: { width: 1200, height: 630 },
  story: { width: 1080, height: 1920 },
};

const COLORS = {
  ground: "#060d17",
  track: "rgba(92, 214, 255, 0.16)",
  accent: "#5cd6ff",
  text: "#eef7fb",
  muted: "rgba(238, 247, 251, 0.62)",
  grid: "rgba(92, 214, 255, 0.045)",
};
const FONT =
  '"Gen Interface JP", "Hiragino Sans", "Noto Sans JP", ui-sans-serif, system-ui, sans-serif';
const MONO = '"Geist Mono Variable", ui-monospace, Menlo, monospace';

// Where each part goes, and how large, for each shape. The story is the
// wide picture's left column and right column stacked, everything larger,
// kept clear of the top and bottom, where Instagram lays its own controls.
export interface Layout {
  left: number;
  markY: number;
  mark: number;
  brand: number;
  titleY: number;
  title: number;
  countY: number;
  count: number;
  total: number;
  shareY: number;
  shareSize: number;
  bar: number;
  timeY: number;
  time: number;
  rows: { x: number; y: number; width: number; label: number; gap: number; size: number };
}

export const LAYOUTS: Record<ImageFormat, Layout> = {
  wide: {
    left: 72,
    markY: 60,
    mark: 44,
    brand: 26,
    titleY: 160,
    title: 24,
    countY: 300,
    count: 132,
    total: 44,
    shareY: 370,
    shareSize: 40,
    bar: 300,
    timeY: 430,
    time: 24,
    rows: { x: 620, y: 92, width: 508, label: 210, gap: 58, size: 22 },
  },
  story: {
    left: 96,
    markY: 280,
    mark: 64,
    brand: 38,
    titleY: 450,
    title: 40,
    countY: 680,
    count: 240,
    total: 72,
    shareY: 790,
    shareSize: 64,
    bar: 560,
    timeY: 880,
    time: 40,
    rows: { x: 96, y: 1010, width: 888, label: 380, gap: 72, size: 34 },
  },
};

// Instagram lays its own controls over a story's top and bottom; nothing of
// the picture goes there.
export const STORY_CLEAR = 250;

// A franchise row's baseline: the rows start under their heading.
export const rowY = (layout: Layout, i: number) => layout.rows.y + layout.rows.gap * (i + 1);

// What the picture says, apart from how it's drawn.
export function pictureText({
  progress,
  t,
  franchiseLabel,
  name,
}: {
  progress: Progress;
  t: Messages;
  franchiseLabel: (franchise: Franchise) => string;
  name?: string;
}) {
  const { works, minutes, franchises } = progress;
  const share = works.total > 0 ? works.watched / works.total : 0;
  return {
    heading: name ? t.progressOf(name) : t.progress,
    watched: String(works.watched),
    total: ` / ${works.total}`,
    share,
    percent: `${Math.round(share * 100)}%`,
    time: `${t.statTime}  ${t.duration(minutes.watched)}`,
    rows: franchises.map((f) => ({
      franchise: f.franchise,
      label: franchiseLabel(f.franchise),
      count: `${f.watched}/${f.total}`,
      share: f.total > 0 ? f.watched / f.total : 0,
      started: f.watched > 0,
    })),
  };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

// A franchise's color as the stylesheet has it: the same class the app's
// bars use, read back from an element carrying it.
function colorOf(franchise: Franchise): string {
  const probe = document.createElement("span");
  probe.className = FRANCHISE_META[franchise].colorClass;
  probe.style.display = "none";
  document.body.append(probe);
  const color = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return color || COLORS.accent;
}

function bar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  share: number,
  color: string,
) {
  ctx.fillStyle = COLORS.track;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, height / 2);
  ctx.fill();
  if (share <= 0) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(height, width * share), height, height / 2);
  ctx.fill();
}

export async function progressImage({
  progress,
  t,
  franchiseLabel,
  name,
  format,
}: {
  progress: Progress;
  t: Messages;
  franchiseLabel: (franchise: Franchise) => string;
  // The name to share it under, if the viewer gave one (Settings).
  name?: string;
  format: ImageFormat;
}): Promise<Blob> {
  const { width, height } = IMAGE_SIZE[format];
  const layout = LAYOUTS[format];
  const text = pictureText({ progress, t, franchiseLabel, name });
  const { heading } = text;

  // The font comes in slices by character: ask for the ones this text uses.
  const used = [
    heading,
    t.statTime,
    t.byFranchise,
    ...text.rows.map((r) => r.label),
    "0123456789%/",
  ].join("");
  const fonts = Promise.all(
    ["400", "600"].map((weight) => document.fonts.load(`${weight} 40px "Gen Interface JP"`, used)),
  ).catch(() => {});
  const [mark] = await Promise.all([loadImage("/favicon-dark.svg"), fonts]);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const { share } = text;

  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = COLORS.grid;
  for (let x = 0; x < width; x += 40) ctx.fillRect(x, 0, 1, height);
  for (let y = 0; y < height; y += 40) ctx.fillRect(0, y, width, 1);
  const glowX = layout.left + 80;
  const glowY = layout.markY + 60;
  const glow = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, width * 0.5);
  glow.addColorStop(0, "rgba(92, 214, 255, 0.16)");
  glow.addColorStop(1, "rgba(92, 214, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const { left } = layout;
  ctx.textBaseline = "alphabetic";
  // The mark and the name.
  if (mark) ctx.drawImage(mark, left, layout.markY, layout.mark, layout.mark);
  ctx.fillStyle = COLORS.text;
  ctx.font = `700 ${layout.brand}px ${MONO}`;
  ctx.fillText("TVA", left + layout.mark * 1.3, layout.markY + layout.mark * 0.72);
  ctx.fillStyle = COLORS.accent;
  ctx.font = `600 ${layout.title}px ${FONT}`;
  ctx.fillText(heading, left, layout.titleY);

  // The headline: works watched of what's out, and the share.
  ctx.fillStyle = COLORS.text;
  ctx.font = `700 ${layout.count}px ${FONT}`;
  const { watched } = text;
  ctx.fillText(watched, left - layout.count * 0.03, layout.countY);
  const watchedWidth = ctx.measureText(watched).width;
  ctx.fillStyle = COLORS.muted;
  ctx.font = `400 ${layout.total}px ${FONT}`;
  ctx.fillText(text.total, left + watchedWidth, layout.countY);

  ctx.fillStyle = COLORS.accent;
  ctx.font = `700 ${layout.shareSize}px ${MONO}`;
  ctx.shadowColor = COLORS.accent;
  ctx.shadowBlur = 18;
  ctx.fillText(text.percent, left, layout.shareY);
  ctx.shadowBlur = 0;
  const barX = left + layout.shareSize * 3;
  const barH = layout.shareSize / 4;
  bar(ctx, barX, layout.shareY - layout.shareSize / 2, layout.bar, barH, share, COLORS.accent);
  ctx.fillStyle = COLORS.muted;
  ctx.font = `400 ${layout.time}px ${FONT}`;
  ctx.fillText(text.time, left, layout.timeY);

  // Every franchise, a row each: its name, its bar in its color, the count.
  const rows = layout.rows;
  ctx.fillStyle = COLORS.muted;
  ctx.font = `400 ${rows.size * 0.85}px ${FONT}`;
  ctx.fillText(t.byFranchise, rows.x, rows.y);
  text.rows.forEach((row, i) => {
    const y = rowY(layout, i);
    const color = colorOf(row.franchise);
    ctx.fillStyle = COLORS.text;
    ctx.font = `600 ${rows.size}px ${FONT}`;
    ctx.fillText(row.label, rows.x, y, rows.label - rows.size);
    ctx.font = `600 ${rows.size}px ${MONO}`;
    ctx.textAlign = "right";
    ctx.fillStyle = row.started ? COLORS.text : COLORS.muted;
    ctx.fillText(row.count, rows.x + rows.width, y);
    ctx.textAlign = "left";
    const countWidth = ctx.measureText("000/000").width + rows.size * 0.6;
    const barWidth = rows.width - rows.label - countWidth;
    bar(
      ctx,
      rows.x + rows.label,
      y - rows.size * 0.45,
      barWidth,
      rows.size * 0.4,
      row.share,
      color,
    );
  });

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("toBlob"))), "image/png"),
  );
}
