import { useEffect, useRef } from "react";

import { motionMs } from "@/lib/motion";

// How fast a drifting row of chips moves, the same whatever its length:
// Places' places and Characters' Earths alike.
const PX_PER_SECOND = 36;

// A row of chips, laid out twice over, that drifts on and round again
// without a seam, and can be scrolled by hand too (a swipe, a wheel, a
// drag). It rests while pointed at or focused and a moment after, and with
// reduced motion (scrolled by hand alone). A wheel's up and down scrolls it
// sideways.
//
// Drifting, the chips slide by a transform the compositor runs: neither
// read nor set the scroll every frame, as either lays the page out, the map
// under it too. Touched, the slide is folded into the scroll, and handed
// back when let go.
export function useDrift<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const row = ref.current;
    const chips = row?.firstElementChild;
    if (!row || !(chips instanceof HTMLElement)) return;
    // The row's widths, kept from its last resize. Half the row is one run
    // of chips: the distance one loop travels.
    let run = 0;
    let room = 0;
    const measure = () => {
      run = row.scrollWidth / 2;
      room = row.scrollWidth - row.clientWidth;
    };
    const loopMs = () => (run / PX_PER_SECOND) * 1000;
    // Scrolled by hand it's kept within the middle of the two runs, a run
    // either way of the same place, so there's room to scroll back as well
    // as on.
    const wrapped = (at: number) => {
      if (run <= 0) return at;
      if (at >= Math.min(run * 1.5, room - 1)) return at - run;
      if (at < run / 2) return at + run;
      return at;
    };
    const settle = () => {
      const at = row.scrollLeft;
      const to = wrapped(at);
      if (to !== at) row.scrollLeft = to;
    };

    let drift: Animation | null = null;
    // Slides on from where it's scrolled to: from the start of the row, as
    // far into the loop as that is, so a whole run's slide stays inside it.
    const start = () => {
      if (drift || run <= 0 || run <= row.clientWidth || motionMs(1) === 0) return;
      const at = row.scrollLeft % run;
      row.scrollLeft = 0;
      drift = chips.animate(
        [{ transform: "translateX(0)" }, { transform: `translateX(${-run}px)` }],
        { duration: loopMs(), iterations: Infinity },
      );
      drift.currentTime = (at / run) * loopMs();
    };
    const stop = () => {
      if (!drift) return;
      const ms = Number(drift.currentTime ?? 0) % loopMs();
      drift.cancel();
      drift = null;
      row.scrollLeft = wrapped((ms / loopMs()) * run);
    };

    let resting = false;
    let timer = 0;
    const rest = () => {
      resting = true;
      clearTimeout(timer);
      timer = 0;
      stop();
    };
    const go = () => {
      timer = 0;
      if (row.matches(":focus-within")) return;
      resting = false;
      start();
    };
    // Let go (a swipe can still be gliding): drift on once it has stopped.
    const goSoon = () => {
      clearTimeout(timer);
      timer = window.setTimeout(go, 600);
    };
    // Scrolled by hand; the drift's own handing over is its own.
    const onScroll = () => {
      if (drift) return;
      settle();
      if (timer) goSoon();
    };
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      row.scrollLeft += event.deltaY;
    };
    const observer = new ResizeObserver(() => {
      stop();
      measure();
      settle();
      if (!resting) start();
    });
    observer.observe(row);
    observer.observe(chips);
    row.addEventListener("pointerenter", rest);
    row.addEventListener("pointerleave", goSoon);
    row.addEventListener("focusin", rest);
    row.addEventListener("focusout", goSoon);
    row.addEventListener("scroll", onScroll, { passive: true });
    // A fling can outrun a wrap made mid-scroll: settle it where it stops.
    row.addEventListener("scrollend", onScroll);
    row.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      drift?.cancel();
      clearTimeout(timer);
      observer.disconnect();
      row.removeEventListener("pointerenter", rest);
      row.removeEventListener("pointerleave", goSoon);
      row.removeEventListener("focusin", rest);
      row.removeEventListener("focusout", goSoon);
      row.removeEventListener("scroll", onScroll);
      row.removeEventListener("scrollend", onScroll);
      row.removeEventListener("wheel", onWheel);
    };
  }, []);
  return ref;
}
