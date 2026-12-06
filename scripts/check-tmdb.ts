// Lists works whose release date differs from TMDB, or whose poster TMDB no
// longer lists, so `src/data/works.ts` can be updated by hand. Needs a TMDB API read access
// token in TMDB_TOKEN (from 1Password via `op run`): pnpm check:tmdb
// Exits 1 when anything differs or a request fails. Works TMDB doesn't list
// yet (404, e.g. an announced season) are only noted.
import { WORKS } from "../src/data/works.ts";
import { diffWork, tmdbPath, type TmdbDetails, type WorkDiff } from "../src/lib/tmdb-diff.ts";
import { forEachWork, tmdb } from "./tmdb.ts";

const diffs: WorkDiff[] = [];
const unlisted: string[] = [];
const failures = await forEachWork(async (work) => {
  const details = await tmdb<TmdbDetails>(`${tmdbPath(work)}?append_to_response=images`);
  if (details) diffs.push(...diffWork(work, details));
  else unlisted.push(`${work.id} (${tmdbPath(work)})`);
});

for (const { id, field, ours, tmdb } of diffs.sort((a, b) => a.id.localeCompare(b.id))) {
  console.log(`${id}  ${field}: ${ours} -> ${tmdb}`);
}
for (const id of unlisted.sort()) console.log(`not on TMDB yet  ${id}`);
for (const failure of failures) console.error(`failed  ${failure}`);
console.log(
  `\n${diffs.length} difference(s), ${failures.length} failure(s), ${unlisted.length} not on TMDB yet, ${WORKS.length} works`,
);
process.exit(diffs.length > 0 || failures.length > 0 ? 1 : 0);
