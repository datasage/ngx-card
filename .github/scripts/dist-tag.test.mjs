// Run: node .github/scripts/dist-tag.test.mjs
import assert from 'node:assert/strict';
import { distTag } from './dist-tag.mjs';

const cases = [
  // [version, registry latest, expected tag]
  ['1.0.0', undefined, 'latest'], // first publish
  ['4.0.1', '4.0.0', 'latest'], // patch on the newest line
  ['4.1.0', '4.0.9', 'latest'],
  ['5.0.0', '4.0.0', 'latest'], // new major
  ['5.0.0', '5.0.0-0', 'latest'], // stable outranks its own prerelease
  ['10.0.0', '9.9.9', 'latest'], // numeric, not string, comparison
  ['2.10.0', '2.9.0', 'latest'],
  ['1.0.6', '4.0.0', 'v1-lts'], // back-port from a maintenance branch
  ['4.0.2', '5.0.0', 'v4-lts'],
  ['4.0.0', '4.0.0', 'v4-lts'], // equal is not higher
  ['5.0.0-0', '4.0.0', 'next'], // prerelease never becomes latest
  ['5.0.0-next.1', undefined, 'next'],
];

for (const [version, latest, expected] of cases) {
  assert.equal(distTag(version, latest), expected, `distTag(${version}, ${latest})`);
}
assert.throws(() => distTag('v1.0.0', '1.0.0'), /not a semver version/);
assert.throws(() => distTag('1.0.0', 'garbage'), /not a semver version/);

console.log(`dist-tag: ${cases.length + 2} cases passed`);
