import { storedState } from "./stored-state";

// Dark (the hologram in the night) or light (the same hologram on a pale
// blueprint). Until the viewer picks one, the system's choice holds and is
// followed as it changes; a pick is remembered on the device. index.html
// runs the same choice inline before the app loads, so the first paint is
// already in the right theme; keep the two in step.
export const THEMES = ["dark", "light"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_KEY = "marvel-timeline:theme";
const STORAGE_KEY = THEME_KEY;
// The browser chrome's color: each theme's --background.
const THEME_COLOR = { dark: "#060d17", light: "#dfe6ec" };

const isTheme = (value: string | null): value is Theme =>
  (THEMES as readonly (string | null)[]).includes(value);

// The viewer's pick, or null before there is one.
const picked = storedState<Theme | null>(
  STORAGE_KEY,
  (raw) => (isTheme(raw) ? raw : null),
  (value) => value ?? "",
);

// The viewer's pick, else the system's. index.html and public/404.html run
// the same rule inline.
export const chooseTheme = (pick: string | null, systemLight: boolean): Theme =>
  isTheme(pick) ? pick : systemLight ? "light" : "dark";

const lightQuery = () => window.matchMedia("(prefers-color-scheme: light)");
const systemTheme = (): Theme => chooseTheme(null, lightQuery().matches);

function apply(theme: Theme) {
  document.documentElement.classList.toggle("light", theme === "light");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
}

// Applies the theme, then follows the system until the viewer picks one.
export function startTheme() {
  apply(picked.get() ?? systemTheme());
  lightQuery().addEventListener("change", () => {
    if (!picked.get()) apply(systemTheme());
  });
}

export function useTheme(): [Theme, (next: Theme) => void] {
  const [current] = picked.use();
  return [
    current ?? systemTheme(),
    (next) => {
      picked.set(next);
      apply(next);
    },
  ];
}
