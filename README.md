# @datasage/ngx-card [![License: MIT](https://img.shields.io/badge/License-MIT-brightgreen.svg)](https://opensource.org/licenses/MIT) [![CI](https://github.com/datasage/ngx-card/actions/workflows/ci.yml/badge.svg)](https://github.com/datasage/ngx-card/actions/workflows/ci.yml)

Angular wrapper for [card.js](https://github.com/jessepollak/card).

> **Fork notice.** This is a maintained fork of [`ihym/ngx-card`](https://github.com/ihym/ngx-card) by Vasilis Diakomanolis (last upstream release 0.2.4, 2017). The fork modernizes the library for Angular 13+ and ships under a new package name on the GitHub Packages npm registry. All credit for the original design goes to the upstream author.

![card](http://i.imgur.com/qG3TenO.gif)

## Compatibility

A new library major ships each time the library adopts an Angular feature that raises its minimum Angular version. A single major spans every Angular version it stays compatible with, and its upper bound widens over patch releases as new Angular majors are verified. Pick the newest line whose floor your app meets.

Release lines, the Angular range each one supports (its peer range), and the part of that range the compat matrix verifies with a production build plus a runtime smoke test (see [`compat/`](./compat)):

| Line  | Supports | Compat-verified | Branch   | Notes                       |
| ----- | -------- | --------------- | -------- | --------------------------- |
| `4.x` | 17.2 – 22 | 17.2 – 22      | `4.x`    | Signal inputs and queries   |
| `3.x` | 16.1 – 22 | 16.1 – 22      | `3.x`    | Attribute-friendly inputs   |
| `2.x` | 14.0 – 22 | 14.0 – 22      | `2.x`    | Standalone directives       |
| `1.x` | 13 – 22  | 14 – 22         | `1.x`    | `CardModule` (NgModule) API |

Angular 13 support on 1.x rests on the library being built with Angular 13; the compat fixture needs Angular 14+.

For the strategic plan — when and why we cut new majors (one per Angular-feature rung, each at the lowest floor it allows) and the adoption ladder for Angular features (standalone, input transforms, signals) — see [`ROADMAP.md`](./ROADMAP.md).

## Installation

This package is published to **GitHub Packages**, not npmjs.com. Add the registry mapping to a project-local `.npmrc` (or your `~/.npmrc`):

```ini
@datasage:registry=https://npm.pkg.github.com
```

Then install:

```bash
npm install --save @datasage/ngx-card
```

GitHub Packages allows anonymous reads of public packages, so no `npm login` is required for installation.

[card.js](https://github.com/jessepollak/card) is a regular runtime dependency (`card@^2.5.4`) and is resolved/bundled by your application's bundler — no `<script>` tag, no global, no jQuery (the `card` package dropped jQuery in 2.5.x).

## Usage

Import the directives into the standalone component (or NgModule) that uses them:

```ts
import { Component } from '@angular/core';
import {
  NgxCard,
  NgxCardCvcTemplate,
  NgxCardExpiryTemplate,
  NgxCardNameTemplate,
  NgxCardNumberTemplate,
} from '@datasage/ngx-card';

@Component({
  selector: 'app-payment',
  standalone: true,
  imports: [NgxCard, NgxCardNumberTemplate, NgxCardNameTemplate, NgxCardExpiryTemplate, NgxCardCvcTemplate],
  templateUrl: './payment.component.html',
})
export class PaymentComponent {}
```

`CardModule` still imports and re-exports the same directives for NgModule-based code, but it is deprecated.

Then add the directives to your form. Both prefixed (`ngxCard*`) and the legacy unprefixed selectors are accepted — pick one style per template:

```html
<div class="card-container"></div>

<form
  ngxCard
  container=".card-container"
  card-width="500"
  [messages]="messages"
  [placeholders]="placeholders"
  [masks]="masks"
  [formatting]="false"
  [debug]="true"
>
  <input type="text" name="number"     ngxCardNumber />
  <input type="text" name="first-name" ngxCardName />
  <input type="text" name="last-name"  ngxCardName />
  <input type="text" name="expiry"     ngxCardExpiry />
  <input type="text" name="cvc"        ngxCardCvc />
</form>
```

You can use multiple inputs of the same kind (e.g. first/last name) — they will be merged into a single rendered field in card.js.

## API

### `[ngxCard]` / `[card]`

| Input          | Type                            | Default                                                   | Notes                                                |
| -------------- | ------------------------------- | --------------------------------------------------------- | ---------------------------------------------------- |
| `container`    | `string \| HTMLElement`         | —                                                         | Selector or DOM element where the card preview lives |
| `card-width`   | `number`                        | `350`                                                     | Pixel width of the rendered card. A plain attribute works: `card-width="500"` |
| `messages`     | `Partial<NgxCardMessages>`      | `{ validDate: 'valid\\nthru', monthYear: 'month/year' }`  | Translation strings                                  |
| `placeholders` | `Partial<NgxCardPlaceholders>`  | dotted defaults                                           | Per-field placeholder text                           |
| `masks`        | `Record<string, unknown>`       | —                                                         | Forwarded to card.js                                 |
| `formatting`   | `boolean`                       | `true`                                                    | Forwarded to card.js. Accepts `formatting="false"` |
| `debug`        | `boolean`                       | `false`                                                   | Forwarded to card.js. A bare `debug` attribute enables it |

Inputs are signal inputs and the field queries are signal queries, so code holding an `NgxCard` instance reads them by calling them, e.g. `card.messages()`.

### `[ngxCardNumber]` / `[card-number]`
### `[ngxCardName]` / `[card-name]`
### `[ngxCardExpiry]` / `[card-expiry]`
### `[ngxCardCvc]` / `[card-cvc]`

Marker directives that auto-assign a unique `name` attribute when one isn't provided.

## Development

```bash
npm install
npm run build      # ng build ngx-card --configuration production -> dist/ngx-card
npm run lint
npm test           # placeholder; tests not yet wired up
```

## Releases

Releases are cut via the **Cut Release** GitHub Actions workflow (manual dispatch). Choose `patch`, `minor`, or `major`; the workflow bumps `projects/ngx-card/package.json`, regenerates `CHANGELOG.md`, tags, pushes, publishes to GitHub Packages, and creates a GitHub Release. Publishing uses the auto-provided `GITHUB_TOKEN` — no separate npm secret is required. The workflow operates on whatever branch it's dispatched from, so maintenance releases for older majors run from their corresponding `*.x` branch.

## Credits

Original library: [`ihym/ngx-card`](https://github.com/ihym/ngx-card) by [Vasilis Diakomanolis](https://github.com/ihym). Underlying credit-card UI: [`card.js`](https://github.com/jessepollak/card) by Jesse Pollak.

## License

MIT — see [LICENSE](./LICENSE). Copyright (c) 2016 Vasilis Diakomanolis, (c) 2026 Dan Johansson.
