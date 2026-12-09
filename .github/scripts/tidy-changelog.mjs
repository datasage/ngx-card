// Tidies the release section that conventional-changelog has just prepended
// to CHANGELOG.md:
//
//   - The angular preset reads a commit's trailers (Co-Authored-By and the
//     like) as part of its BREAKING CHANGE note. They are removed.
//   - The new section can run straight into the previous release's heading.
//     It is separated from it the way the older entries are.
//
// Only the newest section is changed; older entries stay as published.
//
// Usage: node .github/scripts/tidy-changelog.mjs [path, default CHANGELOG.md]
//
// Plain Node (no dependencies), like dist-tag.mjs.
// Tests: node .github/scripts/tidy-changelog.test.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const TRAILER = '(?:Co-authored-by|Signed-off-by|Reviewed-by|Acked-by|Helped-by|Reported-by):[^\\n]*';
// Trailer lines, with the blank line before them if there is one.
const TRAILER_LINES = new RegExp(`\\n\\n?(?:${TRAILER}(?:\\n|$))+`, 'gi');
const RELEASE_HEADING = /^#{1,2} \[/gm;
// Older entries end with three blank lines before the next heading.
const SEPARATOR = '\n\n\n\n';

export function tidyChangelog(text) {
  const headings = [...text.matchAll(RELEASE_HEADING)].map((match) => match.index);
  if (headings.length === 0) {
    return text;
  }
  const end = headings[1] ?? text.length;
  const section = text.slice(0, end).replace(TRAILER_LINES, '\n').trimEnd();
  const rest = text.slice(end);
  return rest ? section + SEPARATOR + rest : `${section}\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2] ?? 'CHANGELOG.md';
  const before = readFileSync(file, 'utf8');
  const after = tidyChangelog(before);
  writeFileSync(file, after);
  console.error(after === before ? `${file}: already tidy` : `${file}: tidied the newest release section`);
}
