# Roadmap & version-change strategy

This document captures the strategic plan for when and why `@datasage/ngx-card` should cut new major versions. It exists so any contributor — human or AI agent — can pick up the long-term direction without reconstructing it from chat history.

Companion documents:

- [`README.md`](./README.md) — versioning policy summary table and consumer-facing usage.
- [`CHANGELOG.md`](./CHANGELOG.md) — what shipped per release.
- [`.github/workflows/compat.yml`](./.github/workflows/compat.yml) + [`compat/test.sh`](./compat/test.sh) + [`compat/smoke.cjs`](./compat/smoke.cjs) — automated build-and-runtime compat of the branch's own build against released Angular versions.

## Versioning policy

**Library majors go up by one each time we adopt an Angular feature that raises the floor.** Each line's floor is recorded in the rung plan below and in the README's release-lines table. *Decided 2026-12-08*, replacing the earlier "major N → Angular ≥ N + 12" mapping, which skipped numbers whenever a rung jumped more than one Angular major.

A single library major can — and should — span multiple Angular versions when it remains compatible. **Bump major only when the floor actually rises** (i.e., we adopt an API not present in the current floor). New Angular major releases are NOT in themselves a reason to cut a new library major: widen the peer dep upper bound on the existing major and ship a patch.

## Posture

*Decided 2026-12-08, superseding "stay on 1.x indefinitely":* **cut a major at each rung where adopting Angular features pays off, and keep each rung's floor as low as that rung's features allow.** Consumers then get the most modern API their Angular version can run, and every older rung stays installable from its maintenance branch.

What did not change: a new Angular major alone is still not a reason for a library major. Widen the peer range on every live line instead.

### Floor rule

A rung's floor is the **earliest Angular minor where every API it adopts exists and the compat smoke test passes at that pinned minor** (for example `compat/test.sh 16.1`). A developer-preview label does not hold a floor up once that Angular version is frozen (no further patch releases, as with 14–18). The API can no longer change under it, and the pinned-minor smoke test checks exactly the behaviour shipped. Record the preview status in the ladder below so the choice is visible.

### Toolchain rule

Each major is **built with its floor's Angular toolchain** (latest patch of the floor major), as 1.x is built with Angular 13. A newer compiler emits `.d.ts` directive metadata (`ɵɵDirectiveDeclaration` input maps, for example) that older consumers' compilers misread. The compat matrix then checks the build upward through the latest Angular major.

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
| **Zoneless** | 18 (exp.) | 20 | **no rung** | None needed. card.js manipulates the DOM itself and the directive never relies on zone-triggered change detection. Angular 21+ scaffolds are zoneless and the compat smoke test passes there on 1.x already. |
| **`afterRenderEffect`, `linkedSignal`, `resource`** | 19–20 | 20 | n/a | None — the directive initialises once. |
| **Angular 22** | — | — | n/a | No deprecations touching APIs this library uses (checked `Directive`, `Input`, `HostBinding`, `ContentChildren`, `QueryList`, `Attribute`, `NgModule`, `ElementRef` in 22.3.2). Peer-range widening only. |

## Rung plan

| Line | Floor | Adopts | Branch | Status |
| ---- | ----- | ------ | ------ | ------ |
| `1.x` | 13 | — (peer range widened to `<23`) | `1.x` | Released [1.0.5](https://github.com/datasage/ngx-card/releases/tag/v1.0.5) |
| `2.x` | 14.0 | Standalone directives, `inject()` | `2.x` | Released [2.0.0](https://github.com/datasage/ngx-card/releases/tag/v2.0.0) |
| `3.x` | 16.1 | `DestroyRef`, input transforms | `3.x` | Released [3.0.0](https://github.com/datasage/ngx-card/releases/tag/v3.0.0) |
| `4.x` | 17.2 | Signal inputs, signal queries | `master` | Released [4.0.0](https://github.com/datasage/ngx-card/releases/tag/v4.0.0) |

No rung for Angular 15 or 18–22: nothing there that the library needs. Standalone became stable in 15 but works from 14.0 (floor rule). Signal APIs reaching stable in 19 does not justify cutting off 17.2–18, and zoneless needs no API.

`CardModule` stays as a deprecated shim on every rung. Removing it would only break people, so its removal is a separate, optional major (see triggers below).

## Non-Angular triggers

| Trigger | Library bump |
| ------- | ------------ |
| **TypeScript major required by adopted Angular** (e.g., TS 5.0+ for Angular 16) | Folds in with the Angular bump that requires it. |
| **Replace card.js with a native Angular implementation** | Major bump regardless of Angular floor. See "Future direction" below. |
| **Drop `CardModule` export** after a standalone migration deprecation window | Major bump on its own (removing a public export is semver-major). |
| **Drop legacy `[card]` / `[card-number]` selector aliases** | Major bump on its own. |
| **ng-packagr APF version change producing incompatible output** | Usually transparent; rarely forces a major. |

## Future direction (not part of the major-bump ladder)

Two paths are on the table for "after we've squeezed all the value out of being a thin card.js wrapper" — see also `MEMORY.md` → "ngx-card long-term goals":

1. **Native re-implementation.** Build the credit-card preview animation directly in Angular templates/components, eliminating the `card` npm dependency entirely. Removes:
   - The CommonJS-bailout warning.
   - The `globalThis.global` polyfill.
   - The dynamic-import workaround in `ngAfterViewInit`.
   - The hand-rolled `card.types.ts` ambient declaration.
   - The Angular 14-16 `card.css` `require` workaround.
   - The unmaintained-upstream risk.
   - The missing teardown: card.js 2.5.4 has no `destroy()`, so the directive's `card.destroy?.()` is a no-op and the preview DOM outlives the directive.
2. **Repackage card.js.** Less ambitious — fork the upstream CoffeeScript source, rebuild as ESM with proper TypeScript types, ship as a separate package. Keeps the directive layer thin but removes most of the toolchain friction.

Either path is its own project, separate from version-bump work.

## Cutting a rung

1. **Is there a feature on the ladder whose payoff justifies a new line?** If it needs no floor bump, ship it in a minor on the current line instead.
2. **What is the lowest floor that feature allows?** Apply the floor rule and add a pinned-minor cell for it to `compat.yml`.
3. **Is there an existing maintenance branch for the current major?** If no, cut `<currentMajor>.x` from `master` BEFORE merging the floor-raising commit, so existing-major users can still get back-ports.
   Add a `github-actions` entry targeting the new branch to [`.github/dependabot.yml`](./.github/dependabot.yml), so its pinned actions keep getting updates.
4. Move the workspace toolchain to the new floor (toolchain rule), adopt the feature, and get the compat matrix green from the floor minor through the latest Angular major.
   In the same PR, set the library version to the next major's prerelease (`2.0.0-0`). The compat fixture picks the consumer API to test from the installed major, and any Cut Release bump type turns `2.0.0-0` into `2.0.0`.
5. Dispatch **Cut Release** with `major`.

Step 3 is the easiest one to forget. The release workflow comments in [`.github/workflows/release.yml`](./.github/workflows/release.yml) reference this branching pattern.

## Updating this document

Touch this file when:

- A new Angular major releases and reshapes the adoption ladder (add a row, update minimum versions).
- We actually cut a new library major (update the rung plan status, link to the release).
- A direction in "Future direction" gets started or scrapped.
- The posture changes.
