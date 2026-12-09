// The loop behind an ambient animation (the globe's light and slow turn,
// space's pulse): at most 30 frames a second, which reads as smooth for
// motion this slow, and none at all while its element is off screen.
// Browsers already stop frames in a hidden tab, but not for an element
// scrolled away or a screen left open in a visible tab. `step` gets the
// time and the milliseconds since the last frame it drew.
const FRAME_MS = 1000 / 30;

export function ambientLoop(element: Element, step: (now: number, elapsed: number) => void) {
  let frame = 0;
  let last = performance.now();
  let drawn = 0;
  let onScreen = true;
  const observer = new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? true;
  });
  observer.observe(element);
  const tick = (now: number) => {
    if (onScreen && now - drawn >= FRAME_MS) {
      step(now, now - last);
      last = now;
      drawn = now;
    } else if (!onScreen) {
      // Off screen the time still passes, so the turn doesn't jump on return.
      last = now;
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
  };
}
