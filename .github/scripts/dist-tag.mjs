// Chooses the npm dist-tag for a release, so that only the highest stable
// version is ever `latest`:
//
//   prerelease (1.2.3-x)                  -> next
//   higher than the registry's `latest`   -> latest (also for a first publish)
//   anything else (a maintenance release) -> v<major>-lts
//
// Usage: node .github/scripts/dist-tag.mjs <package-name> <version>
//
// Prints the tag on stdout. Reads `latest` with `npm view`, so run it where
// npm is authenticated to the package's registry. A registry error other
// than "not found" fails rather than guessing a tag.
//
// Plain Node (no dependencies, no node:test) so it runs on every branch's
// Node, down to 16. Tests: node .github/scripts/dist-tag.test.mjs

import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

function parse(version) {
  const match = SEMVER.exec(version);
  if (!match) {
    throw new Error(`not a semver version: ${version}`);
  }
  return { core: match.slice(1, 4).map(Number), prerelease: match[4] };
}

// True when `a` is a higher version than `b`. Only a stable `a` is ever
// compared, so prerelease ordering reduces to: a stable version outranks a
// prerelease of the same core.
function isHigher(a, b) {
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i++) {
    if (pa.core[i] !== pb.core[i]) {
      return pa.core[i] > pb.core[i];
    }
  }
  return !pa.prerelease && Boolean(pb.prerelease);
}

export function distTag(version, latest) {
  const { core, prerelease } = parse(version);
  if (prerelease) {
    return 'next';
  }
  if (!latest || isHigher(version, latest)) {
    return 'latest';
  }
  return `v${core[0]}-lts`;
}

function registryLatest(pkg) {
  try {
    const out = execFileSync('npm', ['view', pkg, 'dist-tags.latest'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return out.trim() || undefined;
  } catch (error) {
    if (/E404/.test(String(error.stderr))) {
      return undefined;
    }
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [pkg, version] = process.argv.slice(2);
  if (!pkg || !version) {
    console.error('usage: node .github/scripts/dist-tag.mjs <package-name> <version>');
    process.exit(2);
  }
  const latest = registryLatest(pkg);
  const tag = distTag(version, latest);
  console.error(`${pkg}@${version}: registry latest is ${latest ?? '(none)'}, publishing to dist-tag "${tag}"`);
  console.log(tag);
}
