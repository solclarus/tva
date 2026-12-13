import {
  GitFork,
  CalendarClock,
  CircleHelp,
  Cog,
  Info,
  Compass,
  Database,
  EyeOff,
  Heart,
  Languages,
  Layers,
  Lightbulb,
  Scale,
  ScrollText,
  ShieldCheck,
  SunMoon,
  Trash2,
  UserRound,
  CalendarDays,
  ChartColumnBig,
  Clock,
  Earth,
  Gauge,
  Globe2,
  History,
  LayoutGrid,
  Library,
  ListOrdered,
  ListVideo,
  MapPin,
  Map as MapIcon,
  MonitorPlay,
  Play,
  Route,
  Shapes,
  Users,
  type LucideIcon,
} from "lucide-react";

// Each kind of thing one color, wherever its icon shows: in a card's
// properties, home's and Watching's headings, the sidebar's screens and the
// lists beside a view. A little lit, so the icon reads at a glance. The
// colors are globals.css's --tone-*, deeper in the light theme.
const SKY = "var(--tone-sky)";
const ROSE = "var(--tone-rose)";
const TEAL = "var(--tone-teal)";
const AMBER = "var(--tone-amber)";
const VIOLET = "var(--tone-violet)";
const GREEN = "var(--tone-green)";
const BLUE = "var(--tone-blue)";

const TONES = new Map<LucideIcon, string>([
  // Where you are, and what's next.
  [Gauge, SKY],
  [Play, SKY],
  // The works, as a grid or a map.
  [LayoutGrid, BLUE],
  [MapIcon, BLUE],
  // People.
  [Users, ROSE],
  [ListVideo, SKY],
  // Places and Earths.
  [Earth, TEAL],
  [Globe2, TEAL],
  [MapPin, TEAL],
  // What's watched.
  [ChartColumnBig, AMBER],
  // Time: releases, the calendar, running time.
  [CalendarDays, AMBER],
  [CalendarClock, AMBER],
  [History, AMBER],
  [Clock, SKY],
  // Paths through the works.
  [Route, VIOLET],
  [ListOrdered, VIOLET],
  // What a work is.
  [Shapes, VIOLET],
  [Library, ROSE],
  [MonitorPlay, GREEN],
  // The app's own pages.
  [Compass, SKY],
  [GitFork, BLUE],
  [Lightbulb, AMBER],
  [Database, TEAL],
  [EyeOff, ROSE],
  [Heart, ROSE],
  [Scale, VIOLET],
  [ScrollText, BLUE],
  [ShieldCheck, GREEN],
  [SunMoon, AMBER],
  [UserRound, ROSE],
  [Trash2, ROSE],
  [Languages, SKY],
  [CircleHelp, TEAL],
  [Cog, BLUE],
  [Info, VIOLET],
  // The MCU's phases.
  [Layers, BLUE],
]);

// The style that colors an icon in its tone, glowing a little; none for an
// icon without one, which keeps its text's color.
export function toneOf(icon: LucideIcon): React.CSSProperties | undefined {
  const tone = TONES.get(icon);
  return tone
    ? {
        color: tone,
        filter: `drop-shadow(0 0 4px color-mix(in oklab, ${tone} var(--tone-glow), transparent))`,
      }
    : undefined;
}
