// 5.x harness app: the variant's form, written against the 5.x API. Element
// ids match the 4.x app, which is the contract with the parity tests.
// card.css ships inside <ngx-card-preview>, so nothing is registered in
// angular.json.

import { Component } from '@angular/core';
import { NgxCardCvc, NgxCardExpiry, NgxCardForm, NgxCardName, NgxCardNumber, NgxCardPreview } from '@datasage/ngx-card';
import { currentVariant } from '../variants';

@Component({
  selector: 'parity-app',
  imports: [NgxCardForm, NgxCardNumber, NgxCardName, NgxCardExpiry, NgxCardCvc, NgxCardPreview],
  template: `
    <div id="preview">
      <ngx-card-preview
        [for]="card"
        [card-width]="v.width"
        [masks]="v.masks"
        [placeholders]="v.placeholders"
        [messages]="v.messages"
      />
    </div>
    <form ngxCardForm #card="ngxCardForm" [formatting]="v.formatting ?? true">
      @if (v.split) {
        <input id="first-name" ngxCardName />
        <input id="last-name" ngxCardName />
        <input id="number" ngxCardNumber />
        <input id="expiry-month" ngxCardExpiry />
        <input id="expiry-year" ngxCardExpiry />
      } @else {
        <input id="name" ngxCardName [value]="v.prefill?.name ?? ''" />
        <input id="number" ngxCardNumber [value]="v.prefill?.number ?? ''" />
        <input id="expiry" ngxCardExpiry [value]="v.prefill?.expiry ?? ''" />
      }
      <input id="cvc" ngxCardCvc [value]="v.prefill?.cvc ?? ''" />
    </form>
  `,
})
export class App {
  protected readonly v = currentVariant();
}
