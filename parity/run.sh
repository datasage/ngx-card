#!/usr/bin/env bash
# Parity harness: builds the reference (4.x) and candidate (this checkout)
# libraries into harness apps and runs the Playwright parity suite.
#
# Usage: bash parity/run.sh [playwright test args...]
#
# Environment:
#   PARITY_REFERENCE_REF      git ref to pack the reference from (default origin/4.x)
#   PARITY_REFERENCE_TARBALL  use this reference tarball instead of packing one
#   PARITY_CANDIDATE_TARBALL  use this candidate tarball instead of packing one
#   PARITY_SKIP_BUILD=1       reuse parity/dist from the previous run
#   PARITY_CHANNEL            browser channel, e.g. chrome (default: Playwright's Chromium)
#
# Each side's app is chosen by the API its tarball ships: v5 when it has the
# 5.x <ngx-card-preview> component, v4 (the directive API) otherwise. The
# version alone can't tell: the 5.x toolchain lands before the 5.x API.
# See ROADMAP.md, "5.x plan".

set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$here/.." && pwd)"
work="${PARITY_WORK:-$here/.work}"
mkdir -p "$work"

pack_from() { # <source checkout> <destination dir> -> prints tarball path
  local src="$1" dest="$2"
  mkdir -p "$dest"
  (cd "$src" && npm ci --no-audit --no-fund >&2 && npm run build >&2)
  local name
  name="$(cd "$src" && npm pack ./dist/ngx-card --pack-destination "$dest" --silent | tail -1)"
  echo "$dest/$name"
}

major_of() { # <tarball>
  tar -xOzf "$1" package/package.json | node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(0, "utf8")).version.split(".")[0])'
}

app_for() { # <tarball> <scratch dir> -> v4 | v5
  rm -rf "$2" && mkdir -p "$2"
  tar -xzf "$1" -C "$2"
  if grep -rqs 'ngx-card-preview' "$2/package"; then echo v5; else echo v4; fi
}

build_app() { # <tarball> <side: reference|candidate>
  local tarball="$1" side="$2" major app dir
  major="$(major_of "$tarball")"
  if [ "$major" -lt 4 ]; then
    echo "parity: no harness app for ngx-card $major.x" >&2; exit 1
  fi
  app="$(app_for "$tarball" "$work/inspect-$side")"
  echo "::group::Build $side harness app ($app) from $(basename "$tarball")"
  dir="$work/app-$side"
  rm -rf "$dir" && mkdir -p "$dir"
  (cd "$here/app" && tar --exclude=node_modules --exclude=dist --exclude=.angular -cf - .) | (cd "$dir" && tar -xf -)
  (
    cd "$dir"
    npm pkg set "dependencies.@datasage/ngx-card=file:$tarball"
    npm install --no-audit --no-fund
    npx --no-install ng build "$app"
  )
  rm -rf "$here/dist/$side" && mkdir -p "$here/dist"
  cp -R "$dir/dist/$app" "$here/dist/$side"
  echo "$major" > "$here/dist/$side.major"
  echo "::endgroup::"
}

if [ "${PARITY_SKIP_BUILD:-}" != 1 ]; then
  reference="${PARITY_REFERENCE_TARBALL:-}"
  if [ -z "$reference" ]; then
    ref="${PARITY_REFERENCE_REF:-origin/4.x}"
    echo "::group::Pack the reference from $ref"
    rm -rf "$work/reference-src"
    git -C "$repo" worktree add --detach "$work/reference-src" "$ref" >&2
    reference="$(pack_from "$work/reference-src" "$work/tarballs/reference")"
    git -C "$repo" worktree remove --force "$work/reference-src"
    echo "::endgroup::"
  fi

  candidate="${PARITY_CANDIDATE_TARBALL:-}"
  if [ -z "$candidate" ]; then
    echo "::group::Pack the candidate from this checkout"
    candidate="$(pack_from "$repo" "$work/tarballs/candidate")"
    echo "::endgroup::"
  fi

  build_app "$reference" reference
  build_app "$candidate" candidate
fi

cd "$here"
npm ci --no-audit --no-fund
PARITY_CANDIDATE_MAJOR="$(cat dist/candidate.major)" npx --no-install playwright test "$@"
