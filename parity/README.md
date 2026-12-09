# Parity harness

Checks that this branch's build of `@datasage/ngx-card` behaves like the 4.x line (card.js). It is the acceptance bar for the 5.x native engine (ROADMAP.md, "5.x plan").

## How it works

- `run.sh` packs two tarballs: the **reference**, from `origin/4.x`, and the **candidate**, from this checkout.
- Each tarball is installed into its own copy of `app/`, an Angular 21 workspace, and built. The app is picked by the API the tarball ships: `app/v5` if it has the 5.x `<ngx-card-preview>` component, otherwise `app/v4`, which uses the 4.x directive API.
- Both apps render the same form with the same element ids. `app/variants.ts` holds the configurations they share.
- `tests/parity.spec.mjs` drives both builds through every scenario in `tests/scenarios.mjs`. After each step it compares what `tests/observe.mjs` records:
  - input values and classes;
  - card classes;
  - display text and attributes;
  - the scale transform and focus;
  - `card-type-changed` events.

  At the end it compares screenshots of the card. 4.x against itself is pixel-identical, so the tolerance is near zero.

## Running

```sh
PARITY_CHANNEL=chrome bash parity/run.sh            # full run with an installed Chrome
PARITY_SKIP_BUILD=1 bash parity/run.sh -g amex      # reuse the last builds, filter scenarios
```

`run.sh` documents the other environment variables, such as testing a given tarball instead of packing one. The HTML report lands in `parity/playwright-report`.

## Intended differences

When 5.x differs on purpose, add an entry to `tests/allowlist.mjs` with a reason. Don't change a scenario to hide a difference. Entries apply only to candidates of the given major and above, so a 4.x run stays exact.

## Checking the harness itself

A green run only counts if the harness can fail. When changing `observe.mjs`, the scenarios or the tolerance, break a copy of the candidate build on purpose and confirm the suite goes red. For example: change payment's amex grouping regex in the built chunk, or remove card.css's `border-radius:10px`. Then rerun with `PARITY_SKIP_BUILD=1`. The first version was checked this way against five such mutations. For a 5.x candidate, change the library source instead (a formatter in `projects/ngx-card/src/lib/engine/`, a rule in `card-preview.css`) and rerun without `PARITY_SKIP_BUILD`, so the candidate is rebuilt.
