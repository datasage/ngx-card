# Roadmap & version-change strategy

This document captures the strategic plan for when and why `@datasage/ngx-card` should cut new major versions. It exists so any contributor — human or AI agent — can pick up the long-term direction without reconstructing it from chat history.

Companion documents:

- [`README.md`](./README.md) — versioning policy summary table and consumer-facing usage.
- [`CHANGELOG.md`](./CHANGELOG.md) — what shipped per release.
- [`.github/workflows/compat.yml`](./.github/workflows/compat.yml) + [`compat/test.sh`](./compat/test.sh) + [`compat/smoke.cjs`](./compat/smoke.cjs) — automated build-and-runtime compat of the branch's own build against released Angular versions.
- [`parity/`](./parity/README.md) + [`.github/workflows/parity.yml`](./.github/workflows/parity.yml) — Playwright parity harness: this branch's build against 4.x, scenario by scenario and pixel by pixel.

## Versioning policy

**Library majors go up by one at each of these triggers:**

1. **Feature rung:** we adopt an Angular API that the current floor does not have.
2. **Floor leaves Angular's support window:** the floor major's LTS ends (18 months after its release, per [angular.dev/reference/releases](https://angular.dev/reference/releases)). The new major's floor is the oldest Angular major still supported on the day it is cut. *Decided 2026-12-08.* Angular ships a major about every six months, so expect a library major on roughly the same cadence.
3. **Non-Angular breaking change** (see [Non-Angular triggers](#non-angular-triggers)), such as replacing card.js.

Triggers can share one major: 5.x is triggers 2 and 3 together. Majors go up sequentially (*decided 2026-12-08*, replacing the earlier "major N → Angular ≥ N + 12" mapping, which skipped numbers). Each line's floor is recorded in the rung plan below and in the README's release-lines table.

A single library major spans every Angular version it stays compatible with. A new Angular major release is not on its own a reason to cut a library major: widen the peer range on every live line and ship a patch.

## Posture

*Decided 2026-12-08, superseding "stay on 1.x indefinitely":* **cut a major at each rung where adopting Angular features pays off, and keep each rung's floor as low as that rung's features allow, but never below the oldest supported Angular major** (the support bound, added with the 5.x plan). Consumers then get the most modern API their Angular version can run, and every older rung stays installable from its maintenance branch. Lines 1.x–4.x predate the support bound and keep their floors.

What did not change: a new Angular major alone is still not a reason for a library major. Widen the peer range on every live line instead.

### Floor rule

A rung's floor is the **earliest Angular minor where every API it adopts exists and the compat smoke test passes at that pinned minor** (for example `compat/test.sh 16.1`). A developer-preview label does not hold a floor up once that Angular version is frozen (no further patch releases, as with 14–18). The API can no longer change under it, and the pinned-minor smoke test checks exactly the behaviour shipped. Record the preview status in the ladder below so the choice is visible.

**Support bound.** A new major's floor is never below the oldest Angular major still supported when the major is cut (Versioning policy, trigger 2). Work out the feature floor and the support bound separately; the higher one wins, and a pinned-minor compat cell covers it.

### Toolchain rule

Each major is **built with its floor's Angular toolchain** (latest patch of the floor major), as 1.x is built with Angular 13. A newer compiler emits `.d.ts` directive metadata (`ɵɵDirectiveDeclaration` input maps, for example) that older consumers' compilers misread. The compat matrix then checks the build upward through the latest Angular major.

With the support bound, the toolchain is always a supported Angular, so its own security fixes stay reachable. The 4.x toolchain (Angular 17, out of support) carries about 23 open advisories that no 17.x release fixes. Dependabot's security updates try to fix toolchain advisories by moving Angular packages across majors, which breaks this rule. Close those PRs; the next floor move is the fix.

## Adoption ladder

Verified against each version's published `@angular/core` type declarations (2026-12-08). "Exists" is the first minor that exports the API; "stable" is the first minor where it is `@publicApi` rather than `@developerPreview`.

| Adopt | Exists | Stable | Rung | Impact |
| ----- | ------ | ------ | ---- | ------ |
| **Standalone directives** (consumers import directives directly; `CardModule` kept as a deprecated shim) | 14.0 | 15.0 | **2.x** | **High.** The most consumer-visible improvement. |
| **`inject()` for DI** (replace constructor injection) | 14.0 | 14.0 | 2.x | Low-medium. Internal; changes the exported `NgxCardFieldTemplate` constructor. |
| **`DestroyRef`** (replace `OnDestroy` + the `destroyed` flag guarding the dynamic `import('card')`) | 16.0 | 16.0 | **3.x** | Medium. Removes the awkward flag. |
| **Input `transform` + `numberAttribute` / `booleanAttribute`** | 16.1 | 16.1 | 3.x | **Medium, consumer-visible.** `card-width="500"` (as the 1.x README showed) fails `strictTemplates` on 1.x/2.x because the input is `number`; `debug` / `formatting` can be bare attributes. Also collapses the `messages` / `placeholders` setter+getter pairs. |
| **Signals** (`signal()`) | 16.0 | 17.0 | n/a | None on its own. Only useful alongside signal inputs, which bring `computed()`. |
| **Signal inputs** (`input()`) | 17.1 | 19.0 | **4.x** | Medium. Cleaner declarations. Programmatic readers of the directive (`card.container`) now call a signal. |
| **Signal queries** (`contentChildren()`) | 17.2 | 19.0 | 4.x | Low-medium. Replaces the four `@ContentChildren` / `QueryList` fields. Sets the 4.x floor at 17.2. |
| **`HostAttributeToken`** (`inject()` replacement for `@Attribute`) | 17.3 | 17.3 | not adopted | Would raise the 4.x floor from 17.2 for no consumer benefit. Read the static `name` attribute another way. |
| **Required inputs** | 16.0 | 16.0 | n/a | None — no required inputs. |
| **Typed forms, `NgOptimizedImage`, control flow, `@defer`** | 14–17 | — | n/a | None — attribute directives with no templates or forms API. |
| **Zoneless** | 18 (exp.) | 20 | **no rung** | None needed. card.js manipulates the DOM itself and the directive never relies on zone-triggered change detection. Angular 21+ scaffolds are zoneless and the compat smoke test passes there on 1.x already. 5.x drops zone.js from the workspace and is built and tested zoneless (see [5.x plan](#5x-plan)). |
| **`afterRenderEffect`, `linkedSignal`, `resource`** | 19–20 | 20 | n/a | None — the directive initialises once. |
| **Native preview component** (a standalone component with its own template: signal inputs, `computed()`, `@if` / `@for`, `output()`) | 17.0–19.0 | 19.0 | **5.x** | **High.** Replaces card.js: no CommonJS dependency, real types, real teardown. Its feature floor alone would be 19.0; the support bound sets 21.0. |
| **Angular 22** | — | — | n/a | No deprecations touching APIs this library uses (checked `Directive`, `Input`, `HostBinding`, `ContentChildren`, `QueryList`, `Attribute`, `NgModule`, `ElementRef` in 22.3.2). Peer-range widening only. |

## Rung plan

| Line | Floor | Adopts | Branch | Status |
| ---- | ----- | ------ | ------ | ------ |
| `1.x` | 13 | — (peer range widened to `<23`) | `1.x` | Released [1.0.5](https://github.com/datasage/ngx-card/releases/tag/v1.0.5) |
| `2.x` | 14.0 | Standalone directives, `inject()` | `2.x` | Released [2.0.0](https://github.com/datasage/ngx-card/releases/tag/v2.0.0) |
| `3.x` | 16.1 | `DestroyRef`, input transforms | `3.x` | Released [3.0.0](https://github.com/datasage/ngx-card/releases/tag/v3.0.0) |
| `4.x` | 17.2 | Signal inputs, signal queries | `4.x` | Released [4.0.0](https://github.com/datasage/ngx-card/releases/tag/v4.0.0) |
| `5.x` | 21.0 | Native card engine with a component-first API; Angular 21 toolchain | `master` | Released [5.0.0](https://github.com/datasage/ngx-card/releases/tag/v5.0.0) |

No rung for Angular 15 or 18–22: nothing there that the library needs. Standalone became stable in 15 but works from 14.0 (floor rule). Signal APIs reaching stable in 19 does not justify cutting off 17.2–18, and zoneless needs no API. 5.x's floor of 21 comes from the support bound, not from an API.

`CardModule` stays as a deprecated shim on every rung. Removing it would only break people, so its removal is a separate, optional major (see triggers below).

## 5.x plan

*Planned 2026-12-08. Released as 5.0.0 on 2026-12-09; every step below shipped.*

**Why now.**
- **Trigger 2:** Angular 20 left LTS around 2026-11-28. Angular 21 (LTS until about 2027-05-19) is the oldest supported major.
- **Trigger 3:** replacing card.js (formerly "Future direction", path 1).
- One major for both, so consumers migrate once. By trigger 2, 6.x follows when Angular 21 leaves LTS, with floor 22.

**Scope.**
- **Floor and toolchain:**
  - Peer range `>=21.0.0 <23.0.0`.
  - Workspace on the latest Angular 21.2.x, TypeScript 5.9 and ng-packagr 21.
  - Lint on ESLint 10 flat config (ESLint 9 is out of support), with angular-eslint 21 and typescript-eslint 8.
  - CI on Node 22 and 24; Node 18 and 20 are end-of-life.
  - **Zoneless** (*decided 2026-12-08*): the workspace drops `zone.js`, and nothing in the library may depend on zone.js or `NgZone`. The parity apps and the Angular 21+ compat scaffolds run zoneless. Apps that still load zone.js are not a tested configuration: no compat cell runs it.
  - Compat cells `21.0` (pinned floor), `21` and `22`.
- **Dependencies:** drop `card` and the `rxjs` peer. `tslib` is the only runtime dependency.
- **Native engine:** a TypeScript port of what card.js and its `payment` dependency do:
  - card-type detection for the 15 networks card.js recognises;
  - per-type number grouping and lengths;
  - expiry and CVC formatting, and digits-only input;
  - Luhn and expiry validation;
  - focus and flip states;
  - masks, placeholders, messages and width scaling.

  The pure functions get unit tests.
- **Styles:** port `card.css` (MIT, © Jesse Pollak) with attribution, keeping the `jp-card-*` class names so consumers' style overrides still apply.
- **Removed along with card.js:**
  - the `globalThis.global` polyfill;
  - the dynamic `import('card')`;
  - `card.types.ts`;
  - the compat `card.css` `require` workaround;
  - the missing teardown: the preview is an Angular view and is destroyed with it.
- **Not carried over:** the 4.x directive API, `CardModule`, the legacy `[card]` / `[card-number]` selectors and the `container` input. Consumers rewrite their templates for 5.x either way, so the deprecated shims go with it.

**API.** Component-first (*decided 2026-12-08*). Proposed shape, settled in the engine PR's review:

```html
<ngx-card-preview [for]="card" card-width="350" [placeholders]="{ name: 'Your Name' }" />

<form ngxCardForm #card="ngxCardForm" [formGroup]="payment">
  <input ngxCardNumber formControlName="number" autocomplete="cc-number" />
  <input ngxCardName formControlName="name" autocomplete="cc-name" />
  <input ngxCardExpiry formControlName="expiry" autocomplete="cc-exp" />
  <input ngxCardCvc formControlName="cvc" autocomplete="cc-csc" />
</form>
```

- **Field directives:** format the native input as the user types, as card.js does, and report value, focus and validity to the nearest `ngxCardForm`.
- **`<ngx-card-preview>`:** renders the `ngxCardForm` passed in `[for]`, or else the one it is nested in, so it can sit anywhere in the template.
- **Forms:** works with reactive forms, template-driven forms or none, because the directives act on the native input. Signal forms are experimental in Angular 21 and are not targeted.
- **Split fields:** name and expiry can each span two inputs (first and last name; month and year), as card.js allows.
- **Card type:** `ngxCardForm` exposes it as a signal and emits `cardTypeChange`. The document-level `card-type-changed` event that 4.x consumers listened for still fires.
- **Values written by code or forms** (`patchValue`, `[value]`) are formatted in the input without an event, so the form control keeps the value it was given until the user edits it.
- **Accessibility** (*decided 2026-12-09*):
  - The preview is `aria-hidden`. It repeats what the inputs hold, wrapped in logo names and card.js's fine print, so screen readers use the inputs, which the app labels.
  - The field directives add the `cc-*` autocomplete tokens (WCAG 1.3.5), with split name and expiry getting their own. An `autocomplete` set on the input, `off` included, is kept.
  - Number, expiry and CVC get `inputmode="numeric"`.
  - The flip and fade transitions are off under `prefers-reduced-motion`.
  - The compat smoke test checks these and runs axe (WCAG 2.2 A/AA) on a labelled fixture.

**Parity harness (Playwright).** The rewrite must behave largely like 4.x, and a differential harness shows it before 5.0.0 ships:

- **Two apps:** `parity/` holds two Angular 21 harness apps that render the same form with the same element ids. One uses the 4.x API with a tarball built from the `4.x` branch; the other uses the 5.x API with the branch's own build.
- **One suite, both apps:** a single `@playwright/test` suite drives both apps through the same scenarios in each test and asserts that the observations match:
  - input values after typing: grouping per card type, expiry `MM / YY`, CVC length, rejected non-digits, maximum lengths;
  - the card-type class and `jp-card-identified` for a sample number from each network;
  - preview text: number, name, expiry and CVC, including placeholders and masks;
  - the focus highlight (`jp-card-focused`) and the flip (`jp-card-flipped`) per field;
  - validity classes on the inputs;
  - a screenshot of the preview in each state, compared across the two apps within a small pixel tolerance.
- **Allowlist:** intended differences go in one allowlist ([`parity/tests/allowlist.mjs`](./parity/tests/allowlist.mjs)), each with a reason. For 5.x they are places where 4.x was inconsistent: a pasted or autofilled number showed no card type, a typed Diners Club number grouped differently from a pasted one, and a pasted expiry was not formatted.
- **Self-check first:** 4.x against 4.x must pass, and a deliberately altered formatter must fail.
- **CI:** runs on PRs to `master` (`parity.yml`).

**Order of work.** Each step is its own PR:

1. This plan.
2. **Release dist-tags:** publish `latest` only from `master`. `*.x` branches publish to `v<major>-lts` and prereleases to `next`. Applied on every live branch; needed before any 4.x back-port or 5.x prerelease.
3. Cut `4.x` from `master` and add its Dependabot entry.
4. The parity harness with the 4.x app.
5. Toolchain to Angular 21 without zone.js, version `5.0.0-0`, and compat cells `21.0`, `21` and `22`.
6. The native engine, component-first API and ported `card.css`, plus the 5.x harness app, with parity green.
7. A README migration guide from 4.x, including how to label the inputs, then dispatch **Cut Release** with `major`.

## Non-Angular triggers

| Trigger | Library bump |
| ------- | ------------ |
| **TypeScript major required by adopted Angular** (e.g., TS 5.0+ for Angular 16) | Folds in with the Angular bump that requires it. |
| **Replace card.js with a native Angular implementation** | Major bump regardless of Angular floor. Shipped in 5.0.0 (see [5.x plan](#5x-plan)). |
| **Drop `CardModule` export** after a standalone migration deprecation window | Major bump on its own (removing a public export is semver-major). |
| **Drop legacy `[card]` / `[card-number]` selector aliases** | Major bump on its own. |
| **ng-packagr APF version change producing incompatible output** | Usually transparent; rarely forces a major. |

## Future direction

Of the two card.js paths considered earlier, **native re-implementation** shipped in 5.0.0 (see [5.x plan](#5x-plan)). **Repackaging card.js** (rebuilding its CoffeeScript source as typed ESM) is dropped: the native engine removes the same friction and also the unmaintained-upstream risk.

## Cutting a rung

1. **Which trigger applies?** A feature rung, the floor leaving LTS, or a non-Angular breaking change (see Versioning policy). A feature that needs no floor bump ships in a minor on the current line instead.
2. **What is the floor?** The higher of the feature floor (floor rule) and the oldest supported Angular major (support bound). Add a pinned-minor cell for it to `compat.yml`.
3. **Is there an existing maintenance branch for the current major?** If no, cut `<currentMajor>.x` from `master` BEFORE merging the floor-raising commit, so existing-major users can still get back-ports.
   Add a `github-actions` entry targeting the new branch to [`.github/dependabot.yml`](./.github/dependabot.yml), so its pinned actions keep getting updates.
4. Move the workspace toolchain to the new floor (toolchain rule), adopt the feature, and get the compat matrix green from the floor minor through the latest Angular major.
   In the same PR, set the library version to the next major's prerelease (`2.0.0-0`). The compat fixture picks the consumer API to test from the installed major, and any Cut Release bump type turns `2.0.0-0` into `2.0.0`.
5. Dispatch **Cut Release** with `major`.

Step 3 is the easiest one to forget. The release workflow comments in [`.github/workflows/release.yml`](./.github/workflows/release.yml) reference this branching pattern.

## Updating this document

Touch this file when:

- A new Angular major releases and reshapes the adoption ladder (add a row, update minimum versions).
- An Angular major leaves LTS (trigger 2: plan the next major).
- We actually cut a new library major (update the rung plan status, link to the release).
- A direction in "Future direction" gets started or scrapped.
- The posture changes.
