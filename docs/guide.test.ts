import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// guide.md names the test behind each promise as `spec › test title`. These
// checks keep those names pointing at tests that exist, so the guide can't
// drift from what's actually checked.

const ROOT = join(import.meta.dirname, "..");
const guide = readFileSync(join(ROOT, "docs/guide.md"), "utf8");

function findUnitTest(name: string): string | undefined {
  const walk = (dir: string): string | undefined => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        const found = walk(path);
        if (found) return found;
      } else if (entry.name === name) return path;
    }
  };
  return walk(join(ROOT, "src")) ?? (existsSync(join(ROOT, name)) ? join(ROOT, name) : undefined);
}

function specFile(name: string): string | undefined {
  if (name.endsWith(".test.ts")) return findUnitTest(name);
  const path = join(ROOT, "e2e", `${name}.e2e.ts`);
  return existsSync(path) ? path : undefined;
}

// A test's title as written in its file: `test("…"`, `it("…"` or
// `it.each(…)("…"`, possibly broken across lines by the formatter.
function titles(source: string): string[] {
  return [
    ...source.matchAll(/(?:\b(?:test|it)|\.each\([^]*?\))\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g),
  ].map((m) => m[2].replaceAll("\\'", "'"));
}

// Every `name.test.ts`, and every `name › title` (an e2e spec, or a unit
// test file with a title).
const refs = [
  ...guide.matchAll(/`([a-z0-9.-]+\.test\.ts)(?: › ([^`]+))?`|`([a-z0-9.-]+) › ([^`]+)`/g),
].map(([, unit, unitTitle, spec, title]) => ({ spec: unit ?? spec, title: unitTitle ?? title }));

describe("guide.md", () => {
  it("names its checks", () => {
    expect(refs.length).toBeGreaterThan(50);
  });

  it.each(refs.map((ref) => [`${ref.spec}${ref.title ? ` › ${ref.title}` : ""}`, ref]))(
    "%s exists",
    (_, { spec, title }) => {
      const file = specFile(spec);
      expect(file, `no spec named ${spec}`).toBeDefined();
      if (!title) return;
      const names = titles(readFileSync(file!, "utf8"));
      expect(
        names.some((name) => name.includes(title)),
        `no test in ${spec} has "${title}" in its title`,
      ).toBe(true);
    },
  );
});

// A merge left its markers in data.md once, unseen: the formatter had
// indented them. No document keeps one.
describe("the documents", () => {
  const docs = [
    "README.md",
    "CONTRIBUTING.md",
    "CLAUDE.md",
    "SECURITY.md",
    ...readdirSync(join(ROOT, "docs"))
      .filter((f) => f.endsWith(".md"))
      .map((f) => `docs/${f}`),
  ];
  it.each(docs)("%s holds no merge conflict markers", (doc) => {
    const text = readFileSync(join(ROOT, doc), "utf8");
    expect(text).not.toMatch(/^\s*(<{7}|\|{7}|>{7}|\\?={7}$)|^(> ){7}/m);
  });
});
