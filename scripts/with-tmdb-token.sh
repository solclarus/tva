#!/bin/sh
# Runs a TMDB script with TMDB_TOKEN: as the environment already has it
# (CI's secret, or a contributor's own), else read from the maintainer's
# 1Password, which no one else has.
if [ -n "$TMDB_TOKEN" ]; then
  exec "$@"
fi
if command -v op >/dev/null 2>&1; then
  exec op run --env-file .env.tpl -- "$@"
fi
echo "TMDB_TOKEN is not set. Get an API read access token at https://www.themoviedb.org/settings/api and run:" >&2
echo "  TMDB_TOKEN=<token> pnpm <script>" >&2
exit 1
