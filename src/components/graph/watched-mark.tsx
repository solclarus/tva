// A watched work's mark: a bar along the foot of its picture, as a
// streaming app marks what's been watched to the end. Drawn inside the
// picture's frame (which clips it to its corners), the same everywhere a
// work's picture shows.
export function WatchedBar() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-marquee" />
  );
}
