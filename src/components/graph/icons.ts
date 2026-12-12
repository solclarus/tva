import {
  CalendarClock,
  ChartColumnBig,
  Earth,
  Gauge,
  GitFork,
  LayoutGrid,
  ListOrdered,
  Milestone,
  Route,
  Users,
} from "lucide-react";

// The one icon for each thing the app names, wherever it's named: the
// screens, a route, watch-first, the cast, what's coming, the timeline, the
// connections. Their colors are icon-tones.ts's.
export const ICON = {
  home: Gauge,
  works: LayoutGrid,
  characters: Users,
  places: Earth,
  records: ChartColumnBig,
  route: Route,
  watchFirst: ListOrdered,
  cast: Users,
  upcoming: CalendarClock,
  timeline: Milestone,
  connections: GitFork,
} as const;
