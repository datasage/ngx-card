// Intended differences between the reference (4.x) and candidate builds.
// Each entry needs a reason a reviewer can check. Entries apply only when
// the candidate's major is at least `since`, so a 4.x-vs-4.x run stays exact.
//
//   path:  a regular expression matched against the observation path
//          (e.g. /^events\b/), or 'screenshot' for the pixel comparison
//   scenario: optional regular expression; omit to apply everywhere
//
// A regular expression can name 'screenshot' too; allow it only in a
// scenario whose final preview is meant to look different.
//
// Example:
//   { since: 5, path: /^events\b/, reason: '5.x reports the card type through an output, not a document event.' },

export const ALLOWLIST = [
  // 5.x: the native engine. Each entry is behaviour 4.x got wrong or left
  // inconsistent; everything else must match it exactly.
  {
    since: 5,
    scenario: /^number: (paste|autofill)/,
    path: /^(card\.\d+|events\.\d+|screenshot)$/,
    reason:
      'The card type is detected as soon as the number changes. 4.x detected it on keyup or blur only, so a pasted or autofilled number showed no card type.',
  },
  {
    since: 5,
    scenario: /^number: autofill/,
    path: /^(fields\.number\.value|displays\.number\.text)$/,
    reason: 'An autofilled number is formatted like a typed one. 4.x left it as filled.',
  },
  {
    since: 5,
    scenario: /^(network dinersclub|number: dinersclub groups 4-6-4)$/,
    path: /^(fields\.number\.value|displays\.number\.text|screenshot)$/,
    reason:
      'A typed Diners Club number groups 4-6-4, as a pasted one did in 4.x. 4.x grouped typed digits 4-4-4-2 (its typing path only special-cased amex).',
  },
  {
    since: 5,
    scenario: /^expiry: paste$/,
    path: /^(fields\.expiry\.(value|classes\.\d+)|displays\.expiry\.(text|classes\.\d+)|screenshot)$/,
    reason:
      'A pasted expiry is formatted ("12 / 30") and shown at once. 4.x left it as pasted and did not update the preview or validity until the next keyup.',
  },
  {
    since: 5,
    scenario: /^unformatted:/,
    path: /^(card\.\d+|events\.\d+|screenshot)$/,
    reason: 'The card type is detected with formatting off too. 4.x detected it only inside its formatter.',
  },
  {
    since: 5,
    scenario: /prefilled/,
    path: /^fields\.expiry\.value$/,
    reason: 'Initial values are formatted like typed ones, so "12/30" becomes "12 / 30". 4.x reformatted only a prefilled number.',
  },
  {
    since: 5,
    scenario: /^prefilled: focus and edit$/,
    path: /^(fields\.number\.value|displays\.number\.text)$/,
    reason:
      'After formatting a prefilled number, 4.x put the caret back at its pre-format offset (16 of 19, inside the last group), so Backspace and typing edited there. 5.x leaves the caret at the end.',
  },
];

export function isAllowed(candidateMajor, scenarioName, path) {
  return ALLOWLIST.some(
    (entry) =>
      candidateMajor >= entry.since &&
      (!entry.scenario || entry.scenario.test(scenarioName)) &&
      (entry.path === 'screenshot' ? path === 'screenshot' : entry.path.test(path)),
  );
}
