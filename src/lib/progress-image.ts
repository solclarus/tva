import { posterUrl, type WorkNode } from "@/data/works";
import type { Messages } from "@/lib/i18n";
import type { Progress } from "@/lib/progress";

// Your watching as a picture to share: 1200×630 (the size link previews
// use), in the app's hologram colors. On the left the figures; on the right
// a wall of posters, those watched lit (in the recommended order) and then what's next
// in the recommended order, dim, so the picture shows what's done and what's
// left at a glance. TMDB's image CDN allows reading its posters into a
// canvas (it sends Access-Control-Allow-Origin: *).
export const IMAGE = { width: 1200, height: 630 };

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

// The wall: columns of posters running off the right and bottom edges.
const WALL = { left: 600, top: -40, width: 112, height: 168, gap: 12, cols: 6, rows: 4 };

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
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

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export async function progressImage(
  progress: Progress,
  t: Messages,
  site: string,
  // Watched works, in the recommended order, then the next ones to watch.
  wall: { watched: WorkNode[]; next: WorkNode[] },
  // The name to share it under, if the viewer gave one (Settings).
  name?: string,
): Promise<Blob> {
  // The font comes in slices by character: ask for the ones this text uses.
  const text = [
    name ? t.progressOf(name) : t.progress,
    t.statTime,
    t.byPhase,
    site,
    "0123456789%/",
  ].join("");
  const fonts = Promise.all(
    ["400", "600"].map((weight) => document.fonts.load(`${weight} 40px "Gen Interface JP"`, text)),
  ).catch(() => {});
  const slots = WALL.cols * WALL.rows;
  const shown = [
    ...wall.watched.slice(0, slots).map((work) => ({ work, lit: true })),
    ...wall.next.slice(0, Math.max(0, slots - wall.watched.length)).map((work) => ({
      work,
      lit: false,
    })),
  ];
  const [images, mark] = await Promise.all([
    Promise.all(shown.map(({ work }) => loadImage(posterUrl(work, "w185")))),
    loadImage("/favicon-dark.svg"),
    fonts,
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = IMAGE.width;
  canvas.height = IMAGE.height;
  const ctx = canvas.getContext("2d")!;
  const { works, minutes, phases } = progress;
  const share = works.total > 0 ? works.watched / works.total : 0;

  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 0, IMAGE.width, IMAGE.height);
  ctx.fillStyle = COLORS.grid;
  for (let x = 0; x < IMAGE.width; x += 40) ctx.fillRect(x, 0, 1, IMAGE.height);
  for (let y = 0; y < IMAGE.height; y += 40) ctx.fillRect(0, y, IMAGE.width, 1);

  // The wall, each column a little lower than the last, like a shelf seen
  // at an angle.
  shown.forEach(({ lit }, i) => {
    const col = i % WALL.cols;
    const row = Math.floor(i / WALL.cols);
    const x = WALL.left + col * (WALL.width + WALL.gap);
    const y = WALL.top + row * (WALL.height + WALL.gap) + col * 22;
    const img = images[i];
    ctx.save();
    roundedRect(ctx, x, y, WALL.width, WALL.height, 6);
    ctx.clip();
    ctx.globalAlpha = lit ? 1 : 0.22;
    if (img) ctx.drawImage(img, x, y, WALL.width, WALL.height);
    else {
      ctx.fillStyle = "#132238";
      ctx.fillRect(x, y, WALL.width, WALL.height);
    }
    ctx.restore();
    if (lit) {
      ctx.save();
      ctx.strokeStyle = "rgba(92, 214, 255, 0.85)";
      ctx.lineWidth = 2;
      ctx.shadowColor = COLORS.accent;
      ctx.shadowBlur = 14;
      roundedRect(ctx, x, y, WALL.width, WALL.height, 6);
      ctx.stroke();
      ctx.restore();
    }
  });
  // The wall fades into the ground toward the figures.
  const fade = ctx.createLinearGradient(520, 0, 820, 0);
  fade.addColorStop(0, COLORS.ground);
  fade.addColorStop(1, "rgba(6, 13, 23, 0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 820, IMAGE.height);
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 0, 520, IMAGE.height);
  const glow = ctx.createRadialGradient(150, 120, 0, 150, 120, 520);
  glow.addColorStop(0, "rgba(92, 214, 255, 0.16)");
  glow.addColorStop(1, "rgba(92, 214, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 820, IMAGE.height);

  const left = 72;
  ctx.textBaseline = "alphabetic";
  // The mark and the name.
  if (mark) ctx.drawImage(mark, left, 60, 44, 44);
  ctx.fillStyle = COLORS.text;
  ctx.font = `700 26px ${MONO}`;
  ctx.fillText("TVA", left + 58, 92);
  ctx.fillStyle = COLORS.accent;
  ctx.font = `600 24px ${FONT}`;
  ctx.fillText(name ? t.progressOf(name) : t.progress, left, 160);

  // The headline: works watched of what's out, and the share.
  ctx.fillStyle = COLORS.text;
  ctx.font = `700 132px ${FONT}`;
  const watched = String(works.watched);
  ctx.fillText(watched, left - 4, 290);
  const watchedWidth = ctx.measureText(watched).width;
  ctx.fillStyle = COLORS.muted;
  ctx.font = `400 44px ${FONT}`;
  ctx.fillText(` / ${works.total}`, left + watchedWidth, 290);

  ctx.fillStyle = COLORS.accent;
  ctx.font = `700 40px ${MONO}`;
  ctx.shadowColor = COLORS.accent;
  ctx.shadowBlur = 18;
  ctx.fillText(`${Math.round(share * 100)}%`, left, 350);
  ctx.shadowBlur = 0;
  const barX = left + 120;
  ctx.fillStyle = COLORS.track;
  roundedRect(ctx, barX, 330, 300, 10, 5);
  ctx.fill();
  if (share > 0) {
    ctx.fillStyle = COLORS.accent;
    roundedRect(ctx, barX, 330, Math.max(10, 300 * share), 10, 5);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.muted;
  ctx.font = `400 24px ${FONT}`;
  ctx.fillText(`${t.statTime}  ${t.duration(minutes.watched)}`, left, 400);

  // The MCU phase by phase, as small columns that fill.
  ctx.fillStyle = COLORS.muted;
  ctx.font = `400 18px ${FONT}`;
  ctx.fillText(t.byPhase, left, 470);
  const colW = 52;
  phases.forEach((phase, i) => {
    const x = left + i * (colW + 10);
    const filled = phase.total > 0 ? phase.watched / phase.total : 0;
    ctx.fillStyle = COLORS.track;
    roundedRect(ctx, x, 484, colW, 40, 4);
    ctx.fill();
    if (filled > 0) {
      ctx.fillStyle = COLORS.accent;
      roundedRect(ctx, x, 484 + 40 * (1 - filled), colW, 40 * filled, 4);
      ctx.fill();
    }
    ctx.fillStyle = filled > 0.5 ? COLORS.ground : COLORS.text;
    ctx.font = `600 15px ${MONO}`;
    ctx.textAlign = "center";
    ctx.fillText(String(phase.phase), x + colW / 2, 510);
    ctx.textAlign = "left";
  });

  // Where to find it.
  ctx.fillStyle = COLORS.accent;
  ctx.font = `600 20px ${MONO}`;
  ctx.fillText(site.replace(/^https?:\/\//, "").replace(/\/$/, ""), left, IMAGE.height - 50);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("toBlob"))), "image/png"),
  );
}
