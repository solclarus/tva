import {
  ChevronDown,
  CircleHelp,
  Cog,
  Compass,
  Database,
  EyeOff,
  GitFork,
  Heart,
  Info,
  Languages,
  Lightbulb,
  Moon,
  Scale,
  ScrollText,
  ShieldCheck,
  Sun,
  SunMoon,
  Trash2,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import { BuyMeACoffeeMark } from "@/components/graph/buy-me-a-coffee-mark";
import { CHARACTERS } from "@/data/characters";
import { SPOTS } from "@/data/locations";
import { NOT_ON_THE_MAP, type OffMapReason } from "@/data/not-on-the-map";
import { isUpcoming, WORKS } from "@/data/works";
import { LOCALE_NAMES, LOCALES, useI18n, type Locale } from "@/lib/i18n";
import { useShareName } from "@/lib/share-name";
import { useTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { setWatched, useWatched } from "@/lib/watched";

import { Mark } from "./brand";
import { Section as Box, Segmented } from "./filter-controls";
import { toneOf } from "./icon-tones";
import { ICON } from "./icons";
import { EDGE_LEGEND, LineSample } from "./map-legend";
import { PhoneHeader } from "./phone-header";
import { VIEWS } from "./views";

const REPO_URL = "https://github.com/solclarus/tva";
const COFFEE_URL = "https://buymeacoffee.com/solclarus";
const TAGLINE = "For all titles. Always.";

// A heading on the app's pages: its icon in its color (see icon-tones.ts)
// beside its name.
function Heading({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
      <Icon className="size-4 shrink-0" style={toneOf(Icon)} aria-hidden />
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
    <section className="flex flex-col gap-head">
      <Heading icon={icon}>{title}</Heading>
      {children}
    </section>
  );
}

function Section({
  id,
  icon,
  title,
  children,
}: {
  id?: string;
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="flex scroll-mt-16 flex-col gap-head">
      <Heading icon={icon}>{title}</Heading>
      <div className="space-y-2 text-xs/relaxed">{children}</div>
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
function PageShell({
  label,
  icon,
  children,
}: {
  label: string;
  icon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <main
      aria-label={label}
      className="h-dvh overflow-y-auto overscroll-contain hud-ground px-5 pt-10 pb-32 sm:px-8 sm:pt-16 lg:pr-28 lg:pb-16 xl:pr-8"
    >
      <PhoneHeader
        icon={icon}
        screen={label}
        className="-top-10 -mx-5 -mt-10 mb-8 sm:-top-16 sm:-mx-8 sm:-mt-16 sm:mb-12"
      />
      <div data-prose className="mx-auto max-w-3xl">
        {children}
      </div>
    </main>
  );
}

// On a phone the bar along the top names the page: the title is left to
// screen readers there.
function PageTitle({ children }: { children: React.ReactNode }) {
  return <h1 className="text-2xl/tight font-semibold tracking-tight max-lg:sr-only">{children}</h1>;
}

// What TVA is, first: its mark over the hologram's light, the name and
// what it stands for, a line on what it does, and how much it maps.
function AboutHero() {
  const { t } = useI18n();
  const stats = [
    { icon: ICON.works, label: t.displayWorks, value: WORKS.filter((w) => !isUpcoming(w)).length },
    { icon: ICON.characters, label: t.displayCharacters, value: CHARACTERS.length },
    { icon: ICON.places, label: t.displayPlaces, value: SPOTS.length },
  ];
  return (
    <section
      aria-labelledby="about-title"
      className="rounded-surface border border-foreground/10 bg-card/60 p-5 sm:p-6"
    >
      <div className="flex items-center gap-4">
        <Mark className="-my-2 size-16 shrink-0" />
        <div className="min-w-0">
          <h1
            id="about-title"
            className="font-mono text-2xl font-semibold tracking-wide text-foreground"
          >
            {t.aboutTitle}
          </h1>
          <p
            className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground"
            lang="en"
          >
            {t.aboutExpansion}
            {/* The tagline, after the TVA's "For all time. Always."; English
                in either language, as a name is. */}
            <span className="font-medium text-marquee">{TAGLINE}</span>
          </p>
        </div>
      </div>
      <p className="mt-4 text-xs/relaxed text-pretty text-foreground/90">{t.aboutLead}</p>
      <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
        {stats.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-baseline gap-2">
            <dt className="flex items-center gap-1 self-center text-xs text-muted-foreground">
              <Icon className="size-4" style={toneOf(Icon)} aria-hidden />
              {label}
            </dt>
            <dd className="font-mono text-xs font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function AboutPage() {
  const { t, locale } = useI18n();
  // The page draws after the browser's own jump to the hash, inside a scroller
  // of its own, so /about#privacy has to be brought into view here.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, []);
  return (
    <PageShell label={t.about} icon={Info}>
      <AboutHero />

      <div className="mt-section flex flex-col gap-section">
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
            className="inline-flex items-center gap-2 rounded-full bg-[#FFDD00] py-2 pr-4 pl-3 text-xs font-medium text-[#0D0C22] hover:brightness-95 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-none"
          >
            <BuyMeACoffeeMark className="h-4 w-auto" inkClassName="fill-[#0D0C22]" />
            Buy me a coffee
          </a>
        </Section>

        <Section id="terms" icon={ScrollText} title={t.aboutTerms}>
          <Points items={t.aboutTermsList} />
        </Section>

        <Section id="privacy" icon={ShieldCheck} title={t.aboutPrivacy}>
          <Points items={t.aboutPrivacyList} />
        </Section>

        <footer className="flex flex-col gap-head text-xs/relaxed text-muted-foreground">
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

function Points({ items }: { items: readonly string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-4 text-xs/relaxed text-muted-foreground">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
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
        className="inline-flex items-center gap-1 rounded-full border border-tint/10 bg-tint/5 py-0.5 pr-2 pl-3 text-xs hover:bg-tint/10 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
      >
        {open ? t.offMapHide : t.offMapShow(NOT_ON_THE_MAP.length)}
        <ChevronDown
          className={cn("size-4 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && (
        <div className="mt-head flex flex-col gap-block">
          {REASONS.map((reason) => {
            const works = NOT_ON_THE_MAP.filter((work) => work.reason === reason);
            if (works.length === 0) return null;
            return (
              <div key={reason}>
                <h4 className="mb-2 text-xs font-medium text-muted-foreground">
                  {t.offMapReason[reason]}
                </h4>
                <ul className="space-y-2">
                  {works.map((work) => (
                    <li key={work.title} className="rounded-item bg-tint/5 px-3 py-2">
                      <p className="text-xs/snug">
                        {ja ? work.titleJa : work.title}
                        {work.years && (
                          <span className="ml-2 text-xs text-muted-foreground tabular-nums">
                            {work.years}
                          </span>
                        )}
                        {work.removed && (
                          <span className="ml-2 whitespace-nowrap text-muted-foreground">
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
export function HelpPage() {
  const { t } = useI18n();
  return (
    <PageShell label={t.howToUse} icon={CircleHelp}>
      <PageTitle>{t.howToUse}</PageTitle>
      <div className="flex flex-col gap-section lg:mt-block">
        <PageSection icon={Compass} title={t.howViews}>
          <Box>
            {VIEWS.map(({ value, label, icon: Icon }) => (
              <div key={value} className="flex items-start gap-2 text-xs">
                <Icon
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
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
        <PageSection icon={Lightbulb} title={t.howTips}>
          <Box>
            <ul className="flex list-disc flex-col gap-2 pl-4 text-xs">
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
  const [name, setName] = useShareName();
  const watched = useWatched();
  const [confirming, setConfirming] = useState(false);
  return (
    <PageShell label={t.menuSettings} icon={Cog}>
      <PageTitle>{t.menuSettings}</PageTitle>
      <div className="divide-y divide-tint/10 border-y border-tint/10 lg:mt-block">
        <div className="flex items-center justify-between gap-4 py-4">
          <span className="flex items-center gap-3 text-xs">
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
        <div className="flex items-center justify-between gap-4 py-4">
          <span className="flex items-center gap-3 text-xs">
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

      {/* What's shared, and what's kept on this device. */}
      <div className="mt-section divide-y divide-tint/10 border-y border-tint/10">
        <div className="flex items-center justify-between gap-4 py-4">
          <span className="flex flex-col">
            <span className="flex items-center gap-3 text-xs">
              <UserRound className="size-4" style={toneOf(UserRound)} aria-hidden />
              {t.shareNameLabel}
            </span>
            <span className="pl-7 text-xs text-muted-foreground">{t.shareNameHint}</span>
          </span>
          <input
            type="text"
            value={name}
            maxLength={24}
            aria-label={t.shareNameLabel}
            onChange={(event) => setName(event.target.value)}
            className="w-48 rounded-item border border-tint/15 bg-well px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-marquee"
          />
        </div>
        <div className="flex items-center justify-between gap-4 py-4">
          <span className="flex items-center gap-3 text-xs">
            <Trash2 className="size-4" style={toneOf(Trash2)} aria-hidden />
            {t.clearRecords}
          </span>
          {/* Two steps, so a slip doesn't lose them: once to ask, once to clear. */}
          <button
            type="button"
            disabled={watched.size === 0}
            onClick={() => {
              if (!confirming) return setConfirming(true);
              setWatched([...watched], false);
              setConfirming(false);
            }}
            onBlur={() => setConfirming(false)}
            className={cn(
              "rounded-full border px-4 py-2 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none disabled:opacity-40",
              confirming
                ? "border-destructive bg-destructive text-white"
                : "border-tint/20 hover:border-destructive/60 hover:text-destructive",
            )}
          >
            {confirming ? t.clearRecordsConfirm : t.clearRecords}
          </button>
        </div>
      </div>
    </PageShell>
  );
}
