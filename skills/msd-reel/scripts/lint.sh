#!/usr/bin/env bash
# usage: lint.sh N   (seconds, no render) - bundle check of the comps + static layout checks on the resolved spec
set -uo pipefail
N=$1
W="${MSD_WORK:-$PWD/msd-work}"
cd "$W"
E=./node_modules/.bin/esbuild
$E "episodes/day$N/src/entry.tsx" --bundle --outfile=/dev/null --external:remotion --external:react --external:react/jsx-runtime --loader:.json=json --jsx=automatic --log-level=error || { echo "ERROR: comps do not compile"; exit 1; }
$E lib/lint.ts --bundle --platform=node --format=cjs --outfile=.lint.cjs --log-level=error || exit 1
node .lint.cjs "episodes/day$N/src/spec.resolved.json"
