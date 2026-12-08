// Intended differences between the reference (4.x) and candidate builds.
// Each entry needs a reason a reviewer can check. Entries apply only when
// the candidate's major is at least `since`, so a 4.x-vs-4.x run stays exact.
//
//   path:  a regular expression matched against the observation path
//          (e.g. /^events\b/), or 'screenshot' for the pixel comparison
//   scenario: optional regular expression; omit to apply everywhere
//
// Example:
//   { since: 5, path: /^events\b/, reason: '5.x reports the card type through an output, not a document event.' },

export const ALLOWLIST = [];

export function isAllowed(candidateMajor, scenarioName, path) {
  return ALLOWLIST.some(
    (entry) =>
      candidateMajor >= entry.since &&
      (!entry.scenario || entry.scenario.test(scenarioName)) &&
      (entry.path === 'screenshot' ? path === 'screenshot' : entry.path.test(path)),
  );
}
