import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { BuyMeACoffeeMark } from "@/components/graph/buy-me-a-coffee-mark";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { NOT_ON_THE_MAP, type OffMapReason } from "@/data/not-on-the-map";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const REPO_URL = "https://github.com/solclarus/tva";
const COFFEE_URL = "https://buymeacoffee.com/solclarus";
const TAGLINE = "For all titles. Always.";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 py-5">
      <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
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

export function AboutDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, locale } = useI18n();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t.close}>
        {/* The app's icon, in its dark variant, on the hologram's
            ground; beside the name, so it needs no text of its own. */}
        <div className="flex items-center gap-4 pr-8">
          <img
            src={`${import.meta.env.BASE_URL}favicon-dark.svg`}
            alt=""
            className="size-14 shrink-0"
          />
          <div className="min-w-0">
            <DialogTitle className="text-2xl/tight tracking-tight">{t.aboutTitle}</DialogTitle>
            <p className="text-sm text-muted-foreground" lang="en">
              {t.aboutExpansion}
            </p>
            {/* The tagline, after the TVA's "For all time. Always."; English
                in either language, as a name is. */}
            <p className="mt-1 text-xs font-medium text-marquee" lang="en">
              {TAGLINE}
            </p>
          </div>
        </div>
        <DialogDescription className="mt-4 text-sm/relaxed text-foreground">
          {t.aboutLead}
        </DialogDescription>

        <div className="mt-6 divide-y divide-tint/10 border-t border-tint/10">
          <Section title={t.aboutData}>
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

          <Section title={t.aboutOffMap}>
            <p>{t.aboutOffMapBody}</p>
            <OffMapList />
          </Section>

          {/* Support, not payment: everything stays free and open. The
              button in Buy Me a Coffee's own colors and cup. */}
          <Section title={t.aboutSupport}>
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

          <footer className="space-y-2 pt-5 text-xs/relaxed text-muted-foreground">
            <h3 className="sr-only">{t.aboutRights}</h3>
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
      </DialogContent>
    </Dialog>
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
