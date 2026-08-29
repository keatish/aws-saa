#!/usr/bin/env bash
#
# Manual deploy, for when you want to ship without pushing.
#
# The normal path is `git push` — the repo is connected to Cloudflare Workers
# Builds, which runs this same wrangler deploy for you. This script is the
# fallback for deploying uncommitted work.
#
# The check scripts are NOT run here. They are wired into `build.command` in
# wrangler.jsonc, so wrangler runs them itself before uploading anything, and
# they gate a Workers Builds deploy exactly the same way. Running them here too
# would just run them twice.
#
set -euo pipefail
cd "$(cd "$(dirname "$0")" && pwd)"
npx --yes wrangler@latest deploy "$@"
