// 4.x harness app: the variant's form, written against the 4.x directive API.
// Element ids are the contract with the parity tests and the 5.x app.
//
// card.css is registered in angular.json, as a 4.x consumer must: on Angular
// 17+ card.js's own require('./card.css') produces a stylesheet nothing loads.

import { Component } from '@angular/core';
import { NgxCard, NgxCardCvcTemplate, NgxCardExpiryTemplate, NgxCardNameTemplate, NgxCardNumberTemplate } from '@datasage/ngx-card';
import { currentVariant } from '../variants';

@Component({
  selector: 'parity-app',
  imports: [NgxCard, NgxCardNumberTemplate, NgxCardNameTemplate, NgxCardExpiryTemplate, NgxCardCvcTemplate],
  template: `
    <div id="preview"></div>
    <form
      ngxCard
      container="#preview"
      [card-width]="v.width"
      [formatting]="v.formatting ?? true"
      [masks]="v.masks ?? {}"
      [placeholders]="v.placeholders"
      [messages]="v.messages"
    >
      @if (v.split) {
        <input id="first-name" ngxCardName name="first-name" />
        <input id="last-name" ngxCardName name="last-name" />
        <input id="number" ngxCardNumber name="number" />
        <input id="expiry-month" ngxCardExpiry name="expiry-month" />
        <input id="expiry-year" ngxCardExpiry name="expiry-year" />
      } @else {
        <input id="name" ngxCardName name="name" [value]="v.prefill?.name ?? ''" />
        <input id="number" ngxCardNumber name="number" [value]="v.prefill?.number ?? ''" />
        <input id="expiry" ngxCardExpiry name="expiry" [value]="v.prefill?.expiry ?? ''" />
      }
      <input id="cvc" ngxCardCvc name="cvc" [value]="v.prefill?.cvc ?? ''" />
    </form>
  `,
})
export class App {
  protected readonly v = currentVariant();
}
