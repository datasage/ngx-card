# @datasage/ngx-card [![License: MIT](https://img.shields.io/badge/License-MIT-brightgreen.svg)](https://opensource.org/licenses/MIT) [![CI](https://github.com/datasage/ngx-card/actions/workflows/ci.yml/badge.svg)](https://github.com/datasage/ngx-card/actions/workflows/ci.yml)

An animated credit-card preview and card input formatting for Angular: a native port of [card.js](https://github.com/jessepollak/card).

> **Fork notice.** This is a maintained fork of [`ihym/ngx-card`](https://github.com/ihym/ngx-card) by Vasilis Diakomanolis (last upstream release 0.2.4, 2017). The fork modernizes the library for current Angular and ships under a new package name on the GitHub Packages npm registry. Since 5.0 it no longer wraps card.js: the card, its styles and its formatting rules are ported to Angular. All credit for the original design goes to the upstream authors.

![card](https://i.imgur.com/qG3TenO.gif)

## Compatibility

A new library major ships when the library adopts an Angular feature that raises its minimum Angular version, when its floor leaves Angular's LTS window, or for a breaking change of its own. A single major spans every Angular version it stays compatible with, and its upper bound widens over patch releases as new Angular majors are verified. Pick the newest line whose floor your app meets.

Release lines, the Angular range each one supports (its peer range), and the part of that range the compat matrix verifies with a production build plus a runtime smoke test (see [`compat/`](https://github.com/datasage/ngx-card/tree/master/compat)):

| Line  | Supports  | Compat-verified | Branch   | Notes                                   |
| ----- | --------- | --------------- | -------- | --------------------------------------- |
| `5.x` | 21 – 22   | 21.0 – 22       | `master` | Native card engine, component-first API |
| `4.x` | 17.2 – 22 | 17.2 – 22       | `4.x`    | card.js; signal inputs and queries      |
| `3.x` | 16.1 – 22 | 16.1 – 22       | `3.x`    | card.js; attribute-friendly inputs      |
| `2.x` | 14.0 – 22 | 14.0 – 22       | `2.x`    | card.js; standalone directives          |
| `1.x` | 13 – 22   | 14 – 22         | `1.x`    | card.js; `CardModule` (NgModule) API    |

To stay on an older line, install it by major, e.g. `npm install @datasage/ngx-card@4`. Angular 13 support on 1.x rests on the library being built with Angular 13; the compat fixture needs Angular 14+.

5.x is built and tested without zone.js. Apps that still load zone.js are not a tested configuration.

For when and why majors are cut, and the adoption ladder for Angular features, see [`ROADMAP.md`](https://github.com/datasage/ngx-card/blob/master/ROADMAP.md).

## Installation

This package is published to **GitHub Packages**, not npmjs.com. Add the registry mapping to a project-local `.npmrc` (or your `~/.npmrc`):

```ini
@datasage:registry=https://npm.pkg.github.com
```

GitHub Packages needs a token to install, even a public package; without one npm gets `401 Unauthorized`. Create a personal access token (classic) with the `read:packages` scope, and add it to your user `~/.npmrc` rather than the project's, so it isn't committed:

```ini
//npm.pkg.github.com/:_authToken=<your token>
```

For CI, see GitHub's guide to [authenticating to the npm registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry#authenticating-to-github-packages).

Then install:

```bash
npm install --save @datasage/ngx-card
```

The only runtime dependency is `tslib`. The card's styles ship inside the preview component, so there is nothing to add to `angular.json`.

## Usage

Import the directives and the preview component into the standalone component that uses them:

```ts
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  NgxCardCvc,
  NgxCardExpiry,
  NgxCardForm,
  NgxCardName,
  NgxCardNumber,
  NgxCardPreview,
} from '@datasage/ngx-card';

@Component({
  selector: 'app-payment',
  imports: [ReactiveFormsModule, NgxCardForm, NgxCardNumber, NgxCardName, NgxCardExpiry, NgxCardCvc, NgxCardPreview],
  templateUrl: './payment.component.html',
})
export class PaymentComponent {
  readonly payment = new FormGroup({
    number: new FormControl(''),
    name: new FormControl(''),
    expiry: new FormControl(''),
    cvc: new FormControl(''),
  });
}
```

`ngxCardForm` groups the fields, and `<ngx-card-preview>` shows them:

```html
<ngx-card-preview [for]="card" card-width="350" />

<form ngxCardForm #card="ngxCardForm" [formGroup]="payment">
  <label for="cc-number">Card number</label>
  <input id="cc-number" ngxCardNumber formControlName="number" />

  <label for="cc-name">Name on card</label>
  <input id="cc-name" ngxCardName formControlName="name" />

  <label for="cc-exp">Expiry (MM / YY)</label>
  <input id="cc-exp" ngxCardExpiry formControlName="expiry" />

  <label for="cc-csc">Security code</label>
  <input id="cc-csc" ngxCardCvc formControlName="cvc" />
</form>
```

- **Placement:** the preview shows the form passed in `[for]`, or, without `[for]`, the `ngxCardForm` it is nested in.
- **Forms:** the directives act on the native input, so reactive forms, template-driven forms (`ngModel`) and plain inputs all work. Form controls receive the formatted value, e.g. `4242 4242 4242 4242` and `12 / 30`.
- **Values written by code or forms** (`patchValue`, `[value]`) are formatted in the input. The control keeps the value it was given until the user edits the field.
- **Split fields:** two `ngxCardName` inputs are first and last name, and two `ngxCardExpiry` inputs are month and year, in document order.

## Accessibility

- **Label every input.** The library doesn't add labels, so give each input a `<label>` as in the example above.
- **The preview is hidden from assistive technology** (`aria-hidden`). It repeats what the inputs hold, with logo names and fine print around it, so screen readers use the inputs. To announce the detected card type, update a live region of your own from `(cardTypeChange)`.
- **Autocomplete:** each field gets its `autocomplete` token, so browsers and password managers can fill it (WCAG 1.3.5).
  - number: `cc-number`;
  - name: `cc-name`, or `cc-given-name` and `cc-family-name` when split;
  - expiry: `cc-exp`, or `cc-exp-month` and `cc-exp-year`;
  - CVC: `cc-csc`.

  An `autocomplete` attribute on the input, `off` included, is kept.
- **Numeric keyboard:** number, expiry and CVC get `inputmode="numeric"` unless the input sets its own.
- **Reduced motion:** the card's flip and fade transitions are off when the user asks for reduced motion.
- **Validity classes:** `jp-card-invalid` is on an empty field from the start, as in card.js, so it is not an error state by itself. Report errors through your form's validation, in text, once the user has finished with the field.

## API

### `ngxCardForm`

On the `<form>`, or any element around the fields. Export it with `#card="ngxCardForm"`.

| Member           | Kind   | Type                                     | Notes |
| ---------------- | ------ | ---------------------------------------- | ----- |
| `formatting`     | input  | `boolean`, default `true`                | Format and restrict input as it is entered. `formatting="false"` works |
| `cardTypeChange` | output | `NgxCardType`                            | Emits when the detected type changes |
| `cardType`       | signal | `NgxCardType \| null`                    | `null` until the number field first gets a value or loses focus, then `'unknown'` while the number matches no network |
| `number`, `name`, `expiry`, `cvc` | signal | `string`                | The fields' values. Split names are joined with a space, and the expiry has no spaces (`12/30`) |
| `validity`       | signal | `{ number, name, expiry, cvc: boolean }` | Number: a known network, its length and Luhn. Expiry: a date that has not passed. CVC: the type's length, or 3–4 digits while the type is unknown |
| `valid`          | signal | `boolean`                                | Every field is valid |
| `focusedField`   | signal | `'number' \| 'name' \| 'expiry' \| 'cvc' \| null` | |

It also dispatches a `card-type-changed` `CustomEvent` on `document` when the type changes, as 4.x did.

Card types: `amex`, `dankort`, `dinersclub`, `discover`, `elo`, `hipercard`, `jcb`, `laser`, `maestro`, `mastercard`, `mir`, `troy`, `unionpay`, `visaelectron`, `visa`, and `unknown`.

### Field directives

Put each on a native `<input>` inside an `ngxCardForm`. Each one sets `jp-card-valid` or `jp-card-invalid` on its input.

| Directive         | Formatting |
| ----------------- | ---------- |
| `[ngxCardNumber]` | Digits only, grouped for the network (Amex 4-6-5, Diners Club 4-6-4, others by 4), cut to the network's length |
| `[ngxCardName]`   | None |
| `[ngxCardExpiry]` | `MM / YY` (up to a 4-digit year). A first digit of 2–9 becomes `0d / `. Split: month (2 digits) and year (up to 4) |
| `[ngxCardCvc]`    | Up to 4 digits |

### `<ngx-card-preview>`

| Input          | Type                               | Default | Notes |
| -------------- | ---------------------------------- | ------- | ----- |
| `for`          | `NgxCardForm`                      | the enclosing `ngxCardForm` | |
| `card-width`   | `number`                           | natural width (350px) | The card is scaled to this width. `card-width="300"` works |
| `placeholders` | `Partial<NgxCardPlaceholders>`     | `{ number: '•••• •••• •••• ••••', name: 'Full Name', expiry: '••/••', cvc: '•••' }` | Merged with the defaults |
| `messages`     | `Partial<NgxCardMessages>`         | `{ validDate: 'valid\nthru', monthYear: 'month/year' }` | Merged with the defaults |
| `masks`        | `{ cardNumber?: string \| false }` | none    | Replaces the number's digits in the preview, all but the last group's |

The markup, `jp-card-*` class names and styles are card.js's. The styles are global (not encapsulated), so existing `jp-card-*` overrides still apply.

## Migrating from 4.x

5.x needs Angular 21 or newer. If you can't upgrade yet, stay on 4.x: `npm install @datasage/ngx-card@4`.

**1. Remove what card.js needed.** Remove `card` from your `package.json` if you added it, take card.js's `card.css` out of `angular.json`'s `styles`, and drop any patch for card.js's CSS `require`. The preview ships its own styles.

**2. Update imports and templates:**

| 4.x | 5.x |
| --- | --- |
| `NgxCard` (`[ngxCard]` or `[card]`) | `NgxCardForm` (`[ngxCardForm]`, exported as `ngxCardForm`) |
| `container` input and an empty target element | `<ngx-card-preview>`, placed where the card should appear |
| `card-width`, `messages`, `placeholders`, `masks` on the form | The same inputs on `<ngx-card-preview>` |
| `formatting` | `formatting` on `ngxCardForm` |
| `debug` | Removed |
| `NgxCardNumberTemplate`, `NgxCardNameTemplate`, `NgxCardExpiryTemplate`, `NgxCardCvcTemplate` | `NgxCardNumber`, `NgxCardName`, `NgxCardExpiry`, `NgxCardCvc`. The unprefixed selectors (`[card-number]`, …) are gone |
| `CardModule` | Import the standalone classes |
| Generated `name` attributes (`card_number_1`, …) | Not set. Give inputs your own `name` if your code reads it |
| `card-type-changed` on `document` | Still dispatched. `(cardTypeChange)` and `card.cardType()` are the Angular way |

Before:

```html
<div class="card-container"></div>
<form ngxCard container=".card-container" card-width="350" [placeholders]="{ name: 'Your Name' }">
  <input ngxCardNumber formControlName="number" />
  <input ngxCardName formControlName="name" />
  <input ngxCardExpiry formControlName="expiry" />
  <input ngxCardCvc formControlName="cvc" />
</form>
```

After (add labels as in [Usage](#usage)):

```html
<ngx-card-preview [for]="card" card-width="350" [placeholders]="{ name: 'Your Name' }" />
<form ngxCardForm #card="ngxCardForm" [formGroup]="payment">
  <input ngxCardNumber formControlName="number" />
  <input ngxCardName formControlName="name" />
  <input ngxCardExpiry formControlName="expiry" />
  <input ngxCardCvc formControlName="cvc" />
</form>
```

**3. Check the behaviour changes.** Formatting, detection and validation match 4.x except where 4.x was inconsistent. The [parity suite](https://github.com/datasage/ngx-card/tree/master/parity) compares the two in a browser and lists each difference:

- **Paste and autofill:** a pasted or autofilled number shows its card type at once, and autofill is formatted. 4.x waited for a keyup or blur.
- **Diners Club:** a typed number groups 4-6-4, as a pasted one did. 4.x grouped typed digits 4-4-4-2.
- **Pasted expiry:** formatted (`12 / 30`) and shown at once.
- **Initial values:** formatted like typed ones, the expiry included (`12/30` becomes `12 / 30`).
- **`formatting="false"`:** the card type is still detected.
- **Placeholders and messages** are shown as text. 4.x inserted them as HTML.
- **Accessibility defaults:** the preview is `aria-hidden`, and the inputs get `autocomplete` and `inputmode` (see [Accessibility](#accessibility)).
- **Teardown:** the preview is part of your template and is removed with it. card.js left its card in the container.

## Development

```bash
npm install
npm run build       # library -> dist/ngx-card, with LICENSE and README
npm run lint
npm test            # unit tests for the card engine (Vitest)
bash parity/run.sh  # behaviour and pixels against 4.x (see parity/README.md)
bash compat/test.sh 21.0   # a fresh Angular app: install, build, smoke test (Angular 21 needs Node 24's npm)
```

## Releases

Releases are cut with the **Cut Release** GitHub Actions workflow (manual dispatch). Choose `patch`, `minor`, or `major`. The workflow:

1. bumps `projects/ngx-card/package.json`;
2. regenerates `CHANGELOG.md`;
3. tags and pushes;
4. publishes to GitHub Packages;
5. creates a GitHub Release.

Publishing uses the auto-provided `GITHUB_TOKEN`, so no separate npm secret is required.

The workflow runs on whichever branch it is dispatched from, so maintenance releases for older majors run from their `*.x` branch. Only the highest stable version is published as `latest`. Maintenance releases go to `v<major>-lts`, and prereleases to `next`.

## Credits

Original library: [`ihym/ngx-card`](https://github.com/ihym/ngx-card) by [Vasilis Diakomanolis](https://github.com/ihym). The card's design, styles and formatting rules are ported from [card.js](https://github.com/jessepollak/card) and [payment](https://github.com/jessepollak/payment) by Jesse Pollak.

## License

MIT — see [LICENSE](https://github.com/datasage/ngx-card/blob/master/LICENSE), which also carries card.js's and payment's MIT notice for the ported code. Copyright (c) 2016 Vasilis Diakomanolis, (c) 2026 Dan Johansson.
