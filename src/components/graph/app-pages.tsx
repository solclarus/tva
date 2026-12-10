import {
  ChevronDown,
  Compass,
  Database,
  EyeOff,
  GitFork,
  Heart,
  Languages,
  Lightbulb,
  Moon,
  Route,
  Scale,
  Sun,
  SunMoon,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { BuyMeACoffeeMark } from "@/components/graph/buy-me-a-coffee-mark";
import { NOT_ON_THE_MAP, type OffMapReason } from "@/data/not-on-the-map";
import { LOCALE_NAMES, LOCALES, useI18n, type Locale } from "@/lib/i18n";
import { useTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { Section as Box, Segmented } from "./filter-controls";
import { toneOf } from "./icon-tones";
import { EDGE_LEGEND, LineSample } from "./map-legend";
import { RouteList } from "./progress-card";
import { VIEWS } from "./views";

const REPO_URL = "https://github.com/solclarus/tva";
const COFFEE_URL = "https://buymeacoffee.com/solclarus";
const TAGLINE = "For all titles. Always.";

// A heading on the app's pages: its icon in its color (see icon-tones.ts)
// beside its name.
function Heading({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
      <Icon className="size-3.5 shrink-0" style={toneOf(Icon)} aria-hidden />
      {children}
    </h2>
  );
}

// One part of a page: its heading, then what it holds close under it. Parts
// stand well apart (see PageShell's children), so each reads as its own.
function PageSection({
  icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <Heading icon={icon}>{title}</Heading>
      {children}
    </section>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 py-9">
      <Heading icon={icon}>{title}</Heading>
      <div className="space-y-2 text-sm/relaxed">{children}</div>
    </section>
  );
}

// GitHub's mark (Octicons' mark-github); lucide has no brand icons.
function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden>
      <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
    </svg>
  );
}

// The app's own pages, from the menu: a document down the middle of the
// screen, as in a tracker's settings.
function PageShell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <main
      aria-label={label}
      className="h-dvh overflow-y-auto overscroll-contain hud-ground px-5 pt-10 pb-32 sm:px-8 sm:pt-16 lg:pr-28 lg:pb-16 xl:pr-8"
    >
      <div className="mx-auto max-w-3xl">{children}</div>
    </main>
  );
}

function PageTitle({ children }: { children: React.ReactNode }) {
  return <h1 className="text-2xl/tight font-semibold tracking-tight">{children}</h1>;
}

export function AboutPage() {
  const { t, locale } = useI18n();
  return (
    <PageShell label={t.about}>
      {/* The app's icon, in its dark variant, on the hologram's
            ground; beside the name, so it needs no text of its own. */}
      <div className="flex items-center gap-6">
        <img
          src={`${import.meta.env.BASE_URL}favicon-dark.svg`}
          alt=""
          className="size-24 shrink-0 drop-shadow-[0_0_24px_rgb(255_60_60/0.25)]"
        />
        <div className="min-w-0">
          <h1 className="text-4xl/tight font-semibold tracking-tight">{t.aboutTitle}</h1>
          <p className="mt-1 text-base text-muted-foreground" lang="en">
            {t.aboutExpansion}
          </p>
          {/* The tagline, after the TVA's "For all time. Always."; English
                in either language, as a name is. */}
          <p className="mt-2 text-sm font-medium text-marquee" lang="en">
            {TAGLINE}
          </p>
        </div>
      </div>
      <p className="mt-10 text-[0.9375rem]/relaxed text-foreground">{t.aboutLead}</p>

      <div className="mt-10 divide-y divide-tint/10 border-t border-tint/10">
        <Section icon={Database} title={t.aboutData}>
          <p>{t.aboutDataBody}</p>
          <div className="flex items-center gap-3 rounded-item bg-tint/5 p-3">
            <a
              href="https://www.themoviedb.org/"
              target="_blank"
              rel="noreferrer"
              className="shrink-0"
            >
              <img
                src={`${import.meta.env.BASE_URL}tmdb-logo.svg`}
                alt="TMDB"
                width={273}
                height={36}
                className="h-3 w-auto"
              />
            </a>
            <p className="text-xs text-muted-foreground">
              <span lang="en">
                This website uses TMDB and the TMDB APIs but is not endorsed, certified, or
                otherwise approved by TMDB.
              </span>
              {locale === "ja" && (
                <span className="mt-1 block">
                  本サイトは TMDB と TMDB API を利用していますが、TMDB
                  による推奨・認定・承認は受けていません。
                </span>
              )}
            </p>
          </div>
        </Section>

        <Section icon={EyeOff} title={t.aboutOffMap}>
          <p>{t.aboutOffMapBody}</p>
          <OffMapList />
        </Section>

        {/* Support, not payment: everything stays free and open. The
              button in Buy Me a Coffee's own colors and cup. */}
        <Section icon={Heart} title={t.aboutSupport}>
          <p>{t.aboutSupportBody}</p>
          <a
            href={COFFEE_URL}
            target="_blank"
            rel="noreferrer"
            lang="en"
            className="inline-flex items-center gap-2 rounded-full bg-[#FFDD00] py-1.5 pr-3.5 pl-3 text-sm font-medium text-[#0D0C22] hover:brightness-95 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-none"
          >
            <BuyMeACoffeeMark className="h-4.5 w-auto" inkClassName="fill-[#0D0C22]" />
            Buy me a coffee
          </a>
        </Section>

        <footer className="space-y-3 pt-9 text-xs/relaxed text-muted-foreground">
          <Heading icon={Scale}>{t.aboutRights}</Heading>
          <p>{t.aboutRightsBody}</p>
          <p>
            {t.aboutLicenseBody}{" "}
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 whitespace-nowrap underline underline-offset-2 hover:text-foreground"
            >
              <GitHubMark className="size-3" />
              {t.viewOnGitHub}
            </a>
          </p>
        </footer>
      </div>
    </PageShell>
  );
}

const REASONS: OffMapReason[] = ["unlinked", "undated", "unconfirmed", "extra"];

function OffMapList() {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const ja = locale === "ja";
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex items-center gap-1 rounded-full border border-tint/10 bg-tint/5 py-0.5 pr-1.5 pl-2.5 text-xs hover:bg-tint/10 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
      >
        {open ? t.offMapHide : t.offMapShow(NOT_ON_THE_MAP.length)}
        <ChevronDown
          className={cn("size-3.5 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && (
        <div className="mt-3 space-y-4">
          {REASONS.map((reason) => {
            const works = NOT_ON_THE_MAP.filter((work) => work.reason === reason);
            if (works.length === 0) return null;
            return (
              <div key={reason}>
                <h4 className="mb-1.5 text-xs font-medium text-muted-foreground">
                  {t.offMapReason[reason]}
                </h4>
                <ul className="space-y-1.5">
                  {works.map((work) => (
                    <li key={work.title} className="rounded-item bg-tint/5 px-3 py-2">
                      <p className="text-sm/snug">
                        {ja ? work.titleJa : work.title}
                        {work.years && (
                          <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">
                            {work.years}
                          </span>
                        )}
                        {work.removed && (
                          <span className="ml-1.5 whitespace-nowrap text-muted-foreground">
                            {t.offMapRemoved}
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        → {ja ? work.until.ja : work.until.en}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// How to use: the screens, the lines, the routes and some tips.
export function HelpPage({ onRoute }: { onRoute: (id: string) => void }) {
  const { t } = useI18n();
  return (
    <PageShell label={t.howToUse}>
      <PageTitle>{t.howToUse}</PageTitle>
      <div className="mt-10 flex flex-col gap-12">
        <PageSection icon={Compass} title={t.howViews}>
          <Box>
            {VIEWS.map(({ value, label, icon: Icon }) => (
              <div key={value} className="flex items-start gap-2 text-xs">
                <Icon
                  className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                  style={toneOf(Icon)}
                  aria-hidden
                />
                <span>
                  <span className="font-medium">{t[label]}</span>
                  <span className="text-muted-foreground"> · {t.howViewHints[value]}</span>
                </span>
              </div>
            ))}
          </Box>
        </PageSection>
        <PageSection icon={GitFork} title={t.linesPage}>
          <Box>
            {EDGE_LEGEND.map(({ style, label, detail }) => (
              <div key={style} className="flex items-start gap-2 text-xs">
                <span className="flex h-4 items-center">
                  <LineSample style={style} />
                </span>
                <span>
                  {t[label]}
                  {detail && <span className="text-muted-foreground"> · {t[detail]}</span>}
                </span>
              </div>
            ))}
          </Box>
        </PageSection>
        <PageSection icon={Route} title={t.howRoutes}>
          <RouteList onPick={onRoute} />
        </PageSection>
        <PageSection icon={Lightbulb} title={t.howTips}>
          <Box>
            <ul className="flex list-disc flex-col gap-1.5 pl-4 text-xs">
              {t.howTipList.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </Box>
        </PageSection>
      </div>
    </PageShell>
  );
}

// Settings: what the app remembers on this device. Each a row, its name on
// the left and its choice on the right.
export function SettingsPage() {
  const { t, locale, setLocale } = useI18n();
  const [theme, setTheme] = useTheme();
  return (
    <PageShell label={t.menuSettings}>
      <PageTitle>{t.menuSettings}</PageTitle>
      <div className="mt-8 divide-y divide-tint/10 border-y border-tint/10">
        <div className="flex items-center justify-between gap-4 py-3.5">
          <span className="flex items-center gap-2.5 text-sm">
            <SunMoon className="size-4" style={toneOf(SunMoon)} aria-hidden />
            {t.theme}
          </span>
          <Segmented<Theme>
            inline
            label={t.theme}
            value={theme}
            onChange={setTheme}
            options={[
              { value: "dark", label: t.themeDark, icon: Moon },
              { value: "light", label: t.themeLight, icon: Sun },
            ]}
          />
        </div>
        <div className="flex items-center justify-between gap-4 py-3.5">
          <span className="flex items-center gap-2.5 text-sm">
            <Languages className="size-4" style={toneOf(Languages)} aria-hidden />
            {t.language}
          </span>
          <Segmented<Locale>
            inline
            label={t.language}
            value={locale}
            onChange={setLocale}
            options={LOCALES.map((option) => ({
              value: option,
              label: LOCALE_NAMES[option],
              lang: option,
            }))}
          />
        </div>
      </div>
    </PageShell>
  );
}
