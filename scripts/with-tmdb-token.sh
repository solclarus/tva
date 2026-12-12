#!/bin/sh
# Runs a TMDB script with TMDB_TOKEN: as the environment already has it
# (CI's secret), else read from 1Password, which CI doesn't have.
if [ -n "$TMDB_TOKEN" ]; then
  exec "$@"
fi
exec op run --env-file .env.tpl -- "$@"
