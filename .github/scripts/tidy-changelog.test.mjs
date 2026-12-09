// Run: node .github/scripts/tidy-changelog.test.mjs
import assert from 'node:assert/strict';
import { tidyChangelog } from './tidy-changelog.mjs';

// What conventional-changelog generated for 5.0.0 (abridged), prepended to
// an older entry that still has a trailer it published with.
const generated = `# [5.0.0](https://example.test/compare/v4.0.0...v5.0.0) (2026-12-09)


### Features

* **lib:** replace card.js with a native engine ([010b5d4](https://example.test/commit/010b5d4))


### BREAKING CHANGES

* **lib:** the 4.x directive API is removed. Use ngxCardForm, the field
directives and <ngx-card-preview>.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* **lib:** requires Angular 21 or newer.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
# [4.0.0](https://example.test/compare/v3.0.0...v4.0.0) (2026-12-08)


### BREAKING CHANGES

* **lib:** requires Angular 17.2 or newer.

Co-Authored-By: Someone <someone@example.test>



## [3.0.1](https://example.test/compare/v3.0.0...v3.0.1) (2026-12-08)
`;

const tidied = `# [5.0.0](https://example.test/compare/v4.0.0...v5.0.0) (2026-12-09)


### Features

* **lib:** replace card.js with a native engine ([010b5d4](https://example.test/commit/010b5d4))


### BREAKING CHANGES

* **lib:** the 4.x directive API is removed. Use ngxCardForm, the field
directives and <ngx-card-preview>.
* **lib:** requires Angular 21 or newer.



# [4.0.0](https://example.test/compare/v3.0.0...v4.0.0) (2026-12-08)


### BREAKING CHANGES

* **lib:** requires Angular 17.2 or newer.

Co-Authored-By: Someone <someone@example.test>



## [3.0.1](https://example.test/compare/v3.0.0...v3.0.1) (2026-12-08)
`;

let cases = 0;
const check = (actual, expected, message) => {
  assert.equal(actual, expected, message);
  cases++;
};

check(tidyChangelog(generated), tidied, 'trailers removed from the newest section only, and it is separated from 4.0.0');
check(tidyChangelog(tidied), tidied, 'running it again changes nothing');

// A trailer straight after the note, other trailer names, any case.
check(
  tidyChangelog('# [1.1.0](x)\n\n### BREAKING CHANGES\n\n* note\nSigned-off-by: A <a@x>\nco-authored-by: B <b@x>\n'),
  '# [1.1.0](x)\n\n### BREAKING CHANGES\n\n* note\n',
  'trailers without a blank line before them',
);

// A line that only mentions a trailer is kept.
check(
  tidyChangelog('# [1.1.0](x)\n\n* **lib:** drop the Co-Authored-By: trailer from notes\n'),
  '# [1.1.0](x)\n\n* **lib:** drop the Co-Authored-By: trailer from notes\n',
  'text that is not a trailer line',
);

check(tidyChangelog('No releases yet.\n'), 'No releases yet.\n', 'no release heading: unchanged');

console.log(`tidy-changelog: ${cases} cases passed`);
