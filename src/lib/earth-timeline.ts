import { CHARACTER_BY_ID } from "@/data/characters";
import { CROSSINGS } from "@/data/crossings";
import { earthsOf, WORKS, type EarthId, type WorkNode } from "@/data/works";

// The characters view's other way of looking: the Earths as lanes along
// time, each work a dot on its home Earth's lane at its release, and a
// link down to another lane where a work reached it: solid where people
// crossed (src/data/crossings.ts), dashed where the work is only set there
// too. The MCU's lane is the trunk along the top.

// Pixels per year across, and per lane down.
export const YEAR = 120;
export const LANE = 76;
// Room on the left for each lane's name and lead, and above for the years.
export const GUTTER = { left: 260, top: 64, right: 80, bottom: 40 };
// Dots on one lane keep at least this far apart, pushed later if need be.
const DOT_GAP = 13;

export interface Dot {
  work: WorkNode;
  x: number;
}
export interface Lane {
  earth: EarthId;
  y: number;
  dots: Dot[];
  // Where its line runs: from its first dot or link to its last.
  from: number;
  to: number;
}
export interface Link {
  work: WorkNode;
  from: EarthId;
  to: EarthId;
  x: number;
  // Who crossed, if anyone did; none means the work is only set there too.
  people: string[];
}

const yearOf = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return y + ((m - 1) * 30.4 + (d - 1)) / 365;
};

export function layOutTimeline(works: WorkNode[] = WORKS) {
  const dated = works
    .filter((w) => w.releaseDate)
    .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
  const first = Math.floor(yearOf(dated[0].releaseDate));
  const last = Math.ceil(yearOf(dated.at(-1)!.releaseDate) + 0.01);
  const xOf = (date: string) => GUTTER.left + (yearOf(date) - first) * YEAR;

  const dotsBy = new Map<EarthId, Dot[]>();
  for (const work of dated) {
    const home = earthsOf(work)[0];
    const dots = dotsBy.get(home) ?? [];
    const prev = dots.at(-1);
    dots.push({ work, x: Math.max(xOf(work.releaseDate), prev ? prev.x + DOT_GAP : 0) });
    dotsBy.set(home, dots);
  }
  const xOfWork = new Map([...dotsBy.values()].flat().map((d) => [d.work.id, d.x]));
  const byId = new Map(dated.map((w) => [w.id, w]));

  // People who crossed, gathered by the work and the two Earths.
  const links = new Map<string, Link>();
  for (const crossing of CROSSINGS) {
    const work = byId.get(crossing.work);
    const from = CHARACTER_BY_ID.get(crossing.character)?.earth;
    if (!work || !from || from === crossing.to) continue;
    const key = `${work.id}|${from}|${crossing.to}`;
    const link = links.get(key) ?? {
      work,
      from,
      to: crossing.to,
      x: xOfWork.get(work.id)!,
      people: [],
    };
    link.people.push(crossing.character);
    links.set(key, link);
  }
  // A work set on other Earths too reaches them, though no one is listed
  // as crossing there.
  for (const work of dated) {
    const [home, ...others] = earthsOf(work);
    for (const to of others) {
      const crossed = [...links.values()].some(
        (l) => l.work.id === work.id && (l.to === to || l.from === to),
      );
      if (crossed || to === home) continue;
      links.set(`${work.id}|${home}|${to}`, {
        work,
        from: home,
        to,
        x: xOfWork.get(work.id)!,
        people: [],
      });
    }
  }

  // The MCU's lane first, then every other in the order it first appears.
  const firstSeen = new Map<EarthId, number>();
  const see = (earth: EarthId, x: number) =>
    firstSeen.set(earth, Math.min(firstSeen.get(earth) ?? Infinity, x));
  for (const [earth, dots] of dotsBy) see(earth, dots[0].x);
  for (const link of links.values()) {
    see(link.from, link.x);
    see(link.to, link.x);
  }
  const order = [...firstSeen.keys()].sort((a, b) =>
    a === "616" ? -1 : b === "616" ? 1 : firstSeen.get(a)! - firstSeen.get(b)!,
  );
  const lanes: Lane[] = order.map((earth, i) => {
    const dots = dotsBy.get(earth) ?? [];
    const xs = [
      ...dots.map((d) => d.x),
      ...[...links.values()].filter((l) => l.from === earth || l.to === earth).map((l) => l.x),
    ];
    return {
      earth,
      y: GUTTER.top + LANE / 2 + i * LANE,
      dots,
      from: Math.min(...xs),
      to: Math.max(...xs),
    };
  });

  const years = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  return {
    lanes,
    links: [...links.values()],
    years: years.map((year) => ({ year, x: GUTTER.left + (year - first) * YEAR })),
    xOf,
    canvas: {
      width: GUTTER.left + (last - first) * YEAR + GUTTER.right,
      height: GUTTER.top + lanes.length * LANE + GUTTER.bottom,
    },
  };
}
