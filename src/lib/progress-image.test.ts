import { describe, expect, it } from "vitest";

import { FRANCHISE_META, WORKS, isUpcoming } from "@/data/works";
import { MESSAGES } from "@/lib/i18n";
import { progressOf } from "@/lib/progress";

import { IMAGE_SIZE, LAYOUTS, pictureText, rowY, STORY_CLEAR } from "./progress-image";

const t = MESSAGES.en;
const franchiseLabel = (f: keyof typeof FRANCHISE_META) => f;
const out = WORKS.filter((w) => !isUpcoming(w));

describe("the share picture says", () => {
  it("how many of the works out are watched, and the share", () => {
    const watched = new Set(out.slice(0, 10).map((w) => w.id));
    const text = pictureText({ progress: progressOf(watched), t, franchiseLabel });
    expect(text.watched).toBe("10");
    expect(text.total).toBe(` / ${out.length}`);
    expect(text.percent).toBe(`${Math.round((10 / out.length) * 100)}%`);
    expect(text.time.startsWith("Time watched")).toBe(true);
  });

  it("is headed with the name to share under, when one is set", () => {
    const progress = progressOf(new Set());
    expect(pictureText({ progress, t, franchiseLabel }).heading).toBe("Your progress");
    expect(pictureText({ progress, t, franchiseLabel, name: "Mobius" }).heading).toBe(
      "Mobius's progress",
    );
  });

  it("a row per franchise with something out, its count, unstarted ones marked", () => {
    const watched = new Set(out.filter((w) => w.franchise === "mcu").map((w) => w.id));
    const text = pictureText({ progress: progressOf(watched), t, franchiseLabel });
    const mcu = text.rows.find((r) => r.franchise === "mcu")!;
    expect(mcu.share).toBe(1);
    expect(mcu.started).toBe(true);
    expect(text.rows.filter((r) => r.franchise !== "mcu").every((r) => !r.started)).toBe(true);
  });

  it("0% with nothing out to watch, rather than dividing by nothing", () => {
    const empty = {
      works: { watched: 0, total: 0 },
      minutes: { watched: 0, total: 0 },
      phases: [],
      franchises: [],
    };
    expect(pictureText({ progress: empty, t, franchiseLabel }).percent).toBe("0%");
  });
});

describe("the picture's shapes", () => {
  const rows = progressOf(new Set()).franchises.length;

  it("keep every franchise row inside the picture", () => {
    for (const format of ["wide", "story"] as const) {
      expect(rowY(LAYOUTS[format], rows - 1)).toBeLessThan(IMAGE_SIZE[format].height);
    }
  });

  it("keep the story clear of Instagram's controls at its top and bottom", () => {
    const story = LAYOUTS.story;
    expect(story.markY).toBeGreaterThanOrEqual(STORY_CLEAR);
    expect(rowY(story, rows - 1)).toBeLessThanOrEqual(IMAGE_SIZE.story.height - STORY_CLEAR);
  });

  it("are the sizes X and Instagram take", () => {
    expect(IMAGE_SIZE.wide).toEqual({ width: 1200, height: 630 });
    expect(IMAGE_SIZE.story).toEqual({ width: 1080, height: 1920 });
  });
});
