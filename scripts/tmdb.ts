// What every TMDB script shares: the token, a request, and going through
// the works a few at a time. Needs a TMDB API read access token, from the
// environment (TMDB_TOKEN; `pnpm` scripts get it from 1Password via
// `op run --env-file .env.tpl`); a script importing this
// exits at once without one.
import { WORKS, type WorkNode } from "../src/data/works.ts";

const token = process.env.TMDB_TOKEN;
if (!token) {
  console.error("Set TMDB_TOKEN to a TMDB API read access token (themoviedb.org/settings/api).");
  process.exit(2);
}

// A TMDB API path's answer, or null when TMDB doesn't list it (404, e.g. an
// announced season). Any other failure throws.
export async function tmdb<T>(path: string): Promise<T | null> {
  const response = await fetch(`https://api.themoviedb.org/3${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return (await response.json()) as T;
}

// As `tmdb`, for a path that must be there.
export async function tmdbRequired<T>(path: string): Promise<T> {
  const answer = await tmdb<T>(path);
  if (answer === null) throw new Error(`${path}: HTTP 404`);
  return answer;
}

// Runs `run` for every work (or those given), a few at a time, well under
// TMDB's rate limit. Returns what failed, as "id: reason".
export async function forEachWork(
  run: (work: WorkNode) => Promise<void>,
  works: WorkNode[] = WORKS,
): Promise<string[]> {
  const failures: string[] = [];
  const BATCH = 8;
  for (let i = 0; i < works.length; i += BATCH) {
    await Promise.all(
      works.slice(i, i + BATCH).map(async (work) => {
        try {
          await run(work);
        } catch (error) {
          failures.push(`${work.id}: ${(error as Error).message}`);
        }
      }),
    );
  }
  return failures;
}

// Prints the failures and stops, when there are any.
export function exitOnFailures(failures: string[]) {
  if (failures.length === 0) return;
  for (const failure of failures) console.error(`failed  ${failure}`);
  process.exit(1);
}
