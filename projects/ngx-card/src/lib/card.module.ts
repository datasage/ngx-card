import { NgModule } from '@angular/core';
import { NgxCard } from './card.directive';
import {
  NgxCardCvcTemplate,
  NgxCardExpiryTemplate,
  NgxCardNameTemplate,
  NgxCardNumberTemplate,
} from './field-templates.directive';

const DIRECTIVES = [
  NgxCard,
  NgxCardNumberTemplate,
  NgxCardNameTemplate,
  NgxCardExpiryTemplate,
  NgxCardCvcTemplate,
];

/**
 * Re-exports the standalone directives for NgModule-based consumers.
 *
 * @deprecated Import the standalone directives instead, e.g.
 * `imports: [NgxCard, NgxCardNumberTemplate, NgxCardNameTemplate,
 * NgxCardExpiryTemplate, NgxCardCvcTemplate]`. May be removed in a
 * future major.
 */
@NgModule({
  imports: [...DIRECTIVES],
  exports: [...DIRECTIVES],
})
export class CardModule {}
