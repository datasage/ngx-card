#!/usr/bin/env bash
# Scaffolds a minimal Angular app at the given version, installs
# @datasage/ngx-card, replaces the default scaffold with a standalone-
# component fixture that exercises the library, runs a production build,
# then serves the build and runs a headless-Chrome smoke test against it.
#
# Usage: bash compat/test.sh <angular-version>
#   <angular-version>  A major ("22") tests the latest release of that major.
#                      A major.minor ("14.0") pins @angular/* to that minor,
#                      which is how a library floor minor is verified.
#
# Environment:
#   NGX_CARD_TARBALL   Path to an `npm pack` tarball of the library. When
#                      unset, the published @datasage/ngx-card is installed
#                      from GitHub Packages (needs an authenticated .npmrc).
#   CHROME_PATH        Chrome/Chromium executable for the smoke test. When
#                      unset, the installed Google Chrome channel is used.
#
# Build + smoke success = the library is install-build-and-run compatible
# with that Angular version. Failure = floor needs to rise (cut new library
# major) OR a workaround is needed before widening the peer dep range.

set -euo pipefail

ANGULAR_VERSION="${1:?usage: $0 <angular-version>}"
ANGULAR_MAJOR="${ANGULAR_VERSION%%.*}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

LIB_SPEC="@datasage/ngx-card"
if [ -n "${NGX_CARD_TARBALL:-}" ]; then
  LIB_SPEC="$(cd "$(dirname "$NGX_CARD_TARBALL")" && pwd)/$(basename "$NGX_CARD_TARBALL")"
fi

TMPDIR="$(mktemp -d)"
trap 'rm -rf "$TMPDIR"' EXIT

cd "$TMPDIR"

echo "::group::Scaffold Angular $ANGULAR_VERSION app"
npx --yes --package "@angular/cli@$ANGULAR_VERSION" -- ng new compat-app \
  --defaults --skip-git --skip-install --routing=false --style=css
echo "::endgroup::"

cd compat-app

echo "::group::Adjust scaffold package.json"
# - Pinned minor ("14.0"): ng new writes caret ranges (^14.0.x), which npm
#   would resolve to the latest minor of the major. Rewrite @angular/* and
#   @angular-devkit/* to tilde ranges so the floor minor is what gets tested.
# - Angular 14-16 ship TS 4.7-5.0, which cannot PARSE @types/node patches
#   that use TS 5.2+ syntax (Symbol.dispose etc), even with skipLibCheck.
#   Pin @types/node via overrides there. Newer majors parse current
#   @types/node, so their scaffold is left as a consumer would have it.
ANGULAR_VERSION="$ANGULAR_VERSION" ANGULAR_MAJOR="$ANGULAR_MAJOR" node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const pinned = process.env.ANGULAR_VERSION.includes('.');
if (pinned) {
  for (const section of ['dependencies', 'devDependencies']) {
    for (const [name, range] of Object.entries(pkg[section] || {})) {
      if (/^@angular(-devkit)?\//.test(name)) pkg[section][name] = range.replace(/^\^/, '~');
    }
  }
}
if (Number(process.env.ANGULAR_MAJOR) <= 16) {
  pkg.overrides = Object.assign({}, pkg.overrides, { '@types/node': '18.16.0' });
}
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2));
console.log(JSON.stringify({ dependencies: pkg.dependencies, overrides: pkg.overrides }, null, 2));
"
echo "::endgroup::"

echo "::group::Install Angular deps"
npm install
node -p "'Resolved @angular/core ' + require('@angular/core/package.json').version"
echo "::endgroup::"

echo "::group::Install @datasage/ngx-card ($LIB_SPEC)"
# Two-layer compat signal:
#   1. Does the library's peer dep range permit clean installation?
#      (informational -- if narrow, widen projects/ngx-card/package.json
#      peerDependencies once the build below is green.)
#   2. Does the code itself compile, build and run in this Angular version?
# We use --legacy-peer-deps to bypass (1) so we can still test (2) when
# the peer dep range is too narrow.
if npm install "$LIB_SPEC" --dry-run >/dev/null 2>&1; then
  echo "::notice title=Peer dep OK::Library installs cleanly on Angular $ANGULAR_VERSION; peer dep range already permits this version."
else
  echo "::warning title=Peer dep narrow::Clean install on Angular $ANGULAR_VERSION is blocked by peer dep range. If the build below is green, widen projects/ngx-card/package.json peerDependencies and ship a patch release."
fi

npm install "$LIB_SPEC" --legacy-peer-deps
LIB_VERSION="$(node -p "require('@datasage/ngx-card/package.json').version")"
LIB_MAJOR="${LIB_VERSION%%.*}"
echo "Installed @datasage/ngx-card $LIB_VERSION"
echo "::endgroup::"

if [ "$LIB_MAJOR" -lt 5 ]; then
echo "::group::Move card.js's CSS require out of webpack's way"
# card@2.5.x's lib/card.js has `require('./card.css');` at module top
# level for runtime style injection. Webpack's browser builder (Angular
# 14-16) follows that require and chokes on the bare CSS file. Even with
# the file registered in angular.json#styles, webpack STILL follows the
# require from card.js's module body and tries to parse the .css as JS.
#
# Workaround (also what consumers on Angular 14-16 need): copy the .css
# into src/, register it as a global style in angular.json, then strip
# the require() from the installed copy of card.js so webpack stops
# following it. Consumers can apply the same patch via patch-package.
# Angular 17+ esbuild handles the CSS require cleanly without this.
mkdir -p src/styles
cp node_modules/card/lib/card.css src/styles/card.css
node -e "
const fs = require('fs');
const config = JSON.parse(fs.readFileSync('angular.json', 'utf8'));
const cardCss = 'src/styles/card.css';
for (const projName of Object.keys(config.projects || {})) {
  const arch = (config.projects[projName].architect || {}).build;
  if (!arch) continue;
  for (const opts of [arch.options, ...(Object.values(arch.configurations || {}))]) {
    if (!opts) continue;
    opts.styles = opts.styles || [];
    if (!opts.styles.includes(cardCss)) opts.styles.push(cardCss);
  }
}
fs.writeFileSync('angular.json', JSON.stringify(config, null, 2));

// Strip the CSS require from card.js's installed copy so webpack stops
// following it. Idempotent: substitution does nothing if already applied.
const cardJs = 'node_modules/card/lib/card.js';
const src = fs.readFileSync(cardJs, 'utf8');
const patched = src.replace(/require\\(['\"]\\.\\/card\\.css['\"]\\);?/g, '/* css loaded via angular.json#styles */');
if (patched !== src) {
  fs.writeFileSync(cardJs, patched);
  console.log('Patched card.js to remove CSS require.');
}
"
echo "::endgroup::"
fi
# 5.x has no card.js: the preview component ships its own styles.

echo "::group::Replace fixture with standalone consumer (library $LIB_MAJOR.x API)"
# Standalone bootstrap works on Angular 14.0+ (every version we test).
# Avoids @angular/platform-browser-dynamic (dropped from ng new defaults in
# Angular 20+) and sidesteps the standalone-default change in Angular 19+.
#
# The fixture uses the newest consumer API the installed library major
# offers, so each rung is tested the way its README tells consumers to
# use it:
#   1.x  -> CardModule, [card-width] property binding
#   2.x+ -> standalone directives imported directly
#   3.x+ -> static card-width="300" (numberAttribute transform; a string
#           attribute only type-checks under strictTemplates from 3.x)
#   5.x+ -> ngxCardForm, field directives and <ngx-card-preview>, used
#           with reactive forms (@angular/forms ships with ng new), in a
#           form built to pass axe: labelled inputs, 24px targets
rm -rf src/app
mkdir -p src/app

cat > src/main.ts <<'EOF'
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent).catch((err) => console.error(err));
EOF

if [ "$LIB_MAJOR" -ge 5 ]; then
cat > src/app/app.component.ts <<'EOF'
import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  NgxCardCvc,
  NgxCardExpiry,
  NgxCardForm,
  NgxCardName,
  NgxCardNumber,
  NgxCardPreview,
  NgxCardType,
} from '@datasage/ngx-card';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [JsonPipe, ReactiveFormsModule, NgxCardForm, NgxCardNumber, NgxCardName, NgxCardExpiry, NgxCardCvc, NgxCardPreview],
  styles: ['label, input { display: block; } input, button { min-height: 24px; margin-bottom: 8px; }'],
  template: `
    <div class="card-wrapper">
      <ngx-card-preview
        [for]="card"
        card-width="300"
        [messages]="{ validDate: 'good thru' }"
        [placeholders]="{ name: 'Your Name' }"
      />
    </div>
    <form ngxCardForm #card="ngxCardForm" [formGroup]="form" (cardTypeChange)="cardType.set($event)">
      @if (showNumber()) {
        <label for="number">Card number</label>
        <input id="number" ngxCardNumber formControlName="number" />
      }
      <label for="first">First name</label>
      <input id="first" ngxCardName formControlName="first" />
      <label for="last">Last name</label>
      <input id="last" ngxCardName formControlName="last" />
      <label for="expiry">Expiry (MM / YY)</label>
      <input id="expiry" ngxCardExpiry formControlName="expiry" />
      <label for="cvc">Security code</label>
      <input id="cvc" ngxCardCvc formControlName="cvc" autocomplete="off" />
    </form>
    <output id="card-type">{{ cardType() }}</output>
    <output id="model">{{ form.value | json }}</output>
    <button id="fill" type="button" (click)="fill()">Fill</button>
    <button id="remove-number" type="button" (click)="showNumber.set(false)">Remove number</button>
  `,
})
export class AppComponent {
  protected readonly form = new FormGroup({
    number: new FormControl(''),
    first: new FormControl(''),
    last: new FormControl(''),
    expiry: new FormControl(''),
    cvc: new FormControl(''),
  });
  protected readonly cardType = signal<NgxCardType | null>(null);
  protected readonly showNumber = signal(true);

  protected fill(): void {
    this.form.patchValue({ number: '5555555555554444' });
  }
}
EOF
else

if [ "$LIB_MAJOR" -ge 2 ]; then
  CARD_IMPORT="import { NgxCard, NgxCardCvcTemplate, NgxCardExpiryTemplate, NgxCardNameTemplate, NgxCardNumberTemplate } from '@datasage/ngx-card';"
  CARD_IMPORTS="[NgxCard, NgxCardNumberTemplate, NgxCardNameTemplate, NgxCardExpiryTemplate, NgxCardCvcTemplate]"
else
  CARD_IMPORT="import { CardModule } from '@datasage/ngx-card';"
  CARD_IMPORTS="[CardModule]"
fi
if [ "$LIB_MAJOR" -ge 3 ]; then
  WIDTH_BINDING='card-width="300"'
else
  WIDTH_BINDING='[card-width]="300"'
fi

cat > src/app/app.component.ts <<EOF
import { AfterViewInit, Component, ViewChild, ViewContainerRef } from '@angular/core';
$CARD_IMPORT

const CARD_IMPORTS = $CARD_IMPORTS;

// Rendered and destroyed before card.js finishes loading. Its container
// lives outside this component, so a card created after destroy would
// still be visible to the smoke test.
@Component({
  selector: 'app-race',
  standalone: true,
  imports: CARD_IMPORTS,
  template: \`
    <form ngxCard container="#race-target">
      <input ngxCardNumber />
      <input ngxCardName />
      <input ngxCardExpiry />
      <input ngxCardCvc />
    </form>
  \`,
})
export class RaceComponent {}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: CARD_IMPORTS,
  template: \`
    <div class="card-wrapper"></div>
    <form
      ngxCard
      container=".card-wrapper"
      $WIDTH_BINDING
      [messages]="{ validDate: 'good thru' }"
      [placeholders]="{ name: 'Your Name' }"
    >
      <input id="number" ngxCardNumber />
      <input id="first" name="first" ngxCardName />
      <input id="last" ngxCardName />
      <input id="expiry" ngxCardExpiry />
      <input id="cvc" ngxCardCvc />
    </form>
    <div id="race-target"></div>
    <ng-container #race></ng-container>
  \`,
})
export class AppComponent implements AfterViewInit {
  @ViewChild('race', { read: ViewContainerRef }) race!: ViewContainerRef;

  ngAfterViewInit(): void {
    const ref = this.race.createComponent(RaceComponent);
    ref.changeDetectorRef.detectChanges();
    ref.destroy();
  }
}
EOF
fi
cat src/app/app.component.ts
echo "::endgroup::"

echo "::group::Production build"
npx --no-install ng build --configuration production
echo "::endgroup::"

echo "::group::Runtime smoke test (headless Chrome)"
DIST_INDEX="$(find "$PWD/dist" -name index.html | head -1)"
SMOKE_DIR="$TMPDIR/smoke"
mkdir -p "$SMOKE_DIR"
cp "$SCRIPT_DIR/smoke.cjs" "$SMOKE_DIR/"
# playwright-core 1.61 is the last release supporting Node 18 (Angular
# 14-16 cells). Browser binaries are not downloaded; the smoke test drives
# the installed Chrome. axe-core runs the 5.x accessibility check.
npm install --prefix "$SMOKE_DIR" --no-save --no-audit --no-fund playwright-core@1.61 axe-core@4
LIB_MAJOR="$LIB_MAJOR" node "$SMOKE_DIR/smoke.cjs" "$(dirname "$DIST_INDEX")"
echo "::endgroup::"

echo "::notice title=Compat OK::Angular $ANGULAR_VERSION built and ran @datasage/ngx-card $LIB_VERSION"
