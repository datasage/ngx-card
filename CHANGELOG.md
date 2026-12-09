# [5.0.0](https://github.com/datasage/ngx-card/compare/v4.0.0...v5.0.0) (2026-12-09)


### Bug Fixes

* **lib:** address review findings on the native engine ([a657941](https://github.com/datasage/ngx-card/commit/a657941eed9db3ed25d5d3f721a2c4d8b0b94b14))


### Features

* **lib:** make the preview and card fields accessible by default ([284c981](https://github.com/datasage/ngx-card/commit/284c98142352d4f16e74f140ee49928a5b8372ad))
* **lib:** raise the peer floor to Angular 21 ([6566c7d](https://github.com/datasage/ngx-card/commit/6566c7d6fb289d2cfb7b52e3747322d940bc9085))
* **lib:** replace card.js with a native engine and component-first API ([010b5d4](https://github.com/datasage/ngx-card/commit/010b5d446d6f0135743d3a7ea680acf4a3730609))


### BREAKING CHANGES

* **lib:** the 4.x directive API is removed: NgxCard ([ngxCard]
with a container), the *Template field directives, CardModule, and the
legacy [card] / [card-number] selectors. Use ngxCardForm, the field
directives and <ngx-card-preview>.
* **lib:** requires Angular 21 or newer.



# [4.0.0](https://github.com/datasage/ngx-card/compare/v3.0.0...v4.0.0) (2026-12-08)


### Features

* **lib:** adopt signal inputs and signal queries ([5e68d59](https://github.com/datasage/ngx-card/commit/5e68d5916928fc3ee69bd9bd63c3feed934d9f64))
* **lib:** raise the peer floor to Angular 17.2 and document 4.x ([ef5de1a](https://github.com/datasage/ngx-card/commit/ef5de1aa27e648bb968595058cbadd9451ff6de3))


### BREAKING CHANGES

* **lib:** requires Angular 17.2 or newer. Code that reads NgxCard
inputs or queries from an instance must call them (card.messages(),
card.numbers()) and can no longer assign them; queries return readonly
arrays instead of QueryList.



# [3.0.0](https://github.com/datasage/ngx-card/compare/v2.0.0...v3.0.0) (2026-12-08)


### Features

* **lib:** adopt DestroyRef and input transforms ([352f869](https://github.com/datasage/ngx-card/commit/352f86933a7c648a737bc882893f035449da84d8))
* **lib:** raise the peer floor to Angular 16.1 and document 3.x inputs ([e7ab217](https://github.com/datasage/ngx-card/commit/e7ab217749652b2569a0e278147305e5bef0d97e))


### BREAKING CHANGES

* **lib:** requires Angular 16.1 or newer, and rxjs (already a peer
of @angular/core) is now a direct peer. NgxCard no longer implements
OnDestroy. Binding `[formatting]="undefined"` now disables formatting
(booleanAttribute) where card.js previously fell back to its default of
true.



# [2.0.0](https://github.com/datasage/ngx-card/compare/v1.0.5...v2.0.0) (2026-12-08)


### Features

* **lib:** raise the peer floor to Angular 14.0 and document standalone use ([24a5805](https://github.com/datasage/ngx-card/commit/24a5805392766fed9f64ac9c1f24776714e30254))
* **lib:** ship the directives as standalone and inject() their deps ([2428996](https://github.com/datasage/ngx-card/commit/24289963a3a327d5a13092b0f20c863f56759d7d))


### BREAKING CHANGES

* **lib:** Angular 13 is no longer supported; stay on 1.x.
* **lib:** requires Angular 14.0 or newer. NgxCardFieldTemplate
no longer takes constructor arguments; subclasses must drop their
super(elementRef, name) call. CardModule is deprecated.



## [1.0.5](https://github.com/datasage/ngx-card/compare/v1.0.4...v1.0.5) (2026-12-08)


### Bug Fixes

* **lib:** allow Angular 22 as a peer ([fd6dff2](https://github.com/datasage/ngx-card/commit/fd6dff20fc10cb125316129eb81a11246e08305b))



# [0.0.0](https://github.com/datasage/ngx-card/compare/v1.0.3...v0.0.0) (2026-12-08)


### Bug Fixes

* **lib:** allow Angular 14 through 21 as a peer ([83d26c3](https://github.com/datasage/ngx-card/commit/83d26c329bd1d2f2626a1ae21683d4b4ced579a1))



# [0.0.0](https://github.com/datasage/ngx-card/compare/v1.0.2...v0.0.0) (2026-05-03)


### Bug Fixes

* **lib:** polyfill 'global' for card.js and load it via dynamic import ([2520805](https://github.com/datasage/ngx-card/commit/2520805d96873d7c2f75d97671cbd4d7795e104f))



# [0.0.0](https://github.com/datasage/ngx-card/compare/v1.0.1...v0.0.0) (2026-05-03)


### Bug Fixes

* **lib:** stop leaking project-relative path into published d.ts ([6269d1d](https://github.com/datasage/ngx-card/commit/6269d1dba85df8ca6b067fad5e24bb41b5d7948c))



# 0.0.0 (2026-05-03)


### Bug Fixes

* **app:** search for ContentChildren in descendants too ([1c78bd1](https://github.com/datasage/ngx-card/commit/1c78bd1d4a6718ff448db5e3dd9687fcd6e17132)), closes [#1](https://github.com/datasage/ngx-card/issues/1)
* **build:** make ng-packagr build green and lock toolchain ([38d6d2b](https://github.com/datasage/ngx-card/commit/38d6d2bd5e94d83e688b360d5bc0084ab0402412))
* **build:** regenerate package-lock.json after pinning @types/node ([41c7fbe](https://github.com/datasage/ngx-card/commit/41c7fbe2df209d423cb743e2ceabd27e63d84618))


### Features

* **app:** add card module ([9f42383](https://github.com/datasage/ngx-card/commit/9f423837e7af4e981a1388ebcf06b2913155923a))
* **app:** relax card dependency ([dbd839c](https://github.com/datasage/ngx-card/commit/dbd839cedaef516d9ad15a42d66264360deab396))
* **lib:** bundle card.js as a regular dependency ([78d14bf](https://github.com/datasage/ngx-card/commit/78d14bfa9fd864ae7a85fb2f80bed1c0a2f1950b))
* **lib:** modernize directives for Angular 13 with backward-compat selectors ([4141e16](https://github.com/datasage/ngx-card/commit/4141e1653bdc8eed582ffd7e49d2e71e3fbb3e91))



# Changelog

This file is regenerated automatically by `conventional-changelog` during the release workflow. Pre-1.0 history (Angular 2–4 era) is available in the git history.

## Unreleased

### BREAKING CHANGES

- Library now requires Angular 13 or newer. The 0.x line targeted Angular 2–4 and is no longer maintained.
- Build output is the Angular Package Format (FESM2020 + UMD + types) produced by `ng-packagr`. The old `bundles/ngx-card.umd.js` path no longer exists; consumers should import via `'ngx-card'` (not `'ngx-card/ngx-card'`).
- Source moved from `src/` to `projects/ngx-card/src/lib/`.

### Features

- Each directive now accepts both the prefixed (`ngxCard*`) and the legacy unprefixed (`card*`) selector. Existing markup keeps working.
- `NgxCard` disposes the underlying card.js instance in `ngOnDestroy`.
- Strict types on every `@Input`; `NgxCardMessages` and `NgxCardPlaceholders` interfaces exported.
- Field-template directives now share an abstract `NgxCardFieldTemplate` base, also exported for advanced consumers.

### Build

- Replaced gulp + custom webpack bundle with Angular CLI + ng-packagr.
- Replaced tslint with `@angular-eslint`.
- Replaced Travis CI (Node 6) with GitHub Actions (Node 16/18 matrix).
- Manual-dispatch `Cut Release` workflow handles version bump, changelog, build, tag, npm publish, and GitHub Release.
