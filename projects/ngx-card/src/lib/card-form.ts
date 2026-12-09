import {
  booleanAttribute,
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
  inject,
  input,
  output,
  Signal,
  signal,
  untracked,
} from '@angular/core';
import { cardTypeOf, NgxCardType } from './engine/card-types';
import { expiryText, joinValues } from './engine/display';
import { isValidCardNumber, isValidCvc, isValidExpiry, parseExpiry } from './engine/validate';
import { NgxCardFieldKind } from './types';

/** What a field directive registers with its form. */
export interface NgxCardFieldRef {
  readonly kind: NgxCardFieldKind;
  readonly element: HTMLElement;
  readonly value: Signal<string>;
  readonly focused: Signal<boolean>;
}

export interface NgxCardValidity {
  number: boolean;
  name: boolean;
  expiry: boolean;
  cvc: boolean;
}

// The constant is read off the element: there is no `Node` global outside a browser.
const inDocumentOrder = (a: NgxCardFieldRef, b: NgxCardFieldRef): number =>
  a.element.compareDocumentPosition(b.element) & a.element.DOCUMENT_POSITION_PRECEDING ? 1 : -1;

/**
 * Groups the card's field directives and holds what the preview shows:
 * the joined field values, their validity, the focused field and the card
 * type. Put it on the `<form>` (or any element) around the fields and pass
 * it to `<ngx-card-preview [for]>`, or nest the preview inside it.
 */
@Directive({ selector: '[ngxCardForm]', exportAs: 'ngxCardForm' })
export class NgxCardForm {
  /** Format and restrict input as it is entered. When false, fields keep what is typed. */
  readonly formatting = input(true, { transform: booleanAttribute });

  /** Emits each time the detected card type changes, as 4.x's `card-type-changed` event did. */
  readonly cardTypeChange = output<NgxCardType>();

  private readonly document = inject(DOCUMENT);
  private readonly fields = signal<readonly NgxCardFieldRef[]>([]);
  private readonly detectedType = signal<NgxCardType | null>(null);
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));
  }

  /**
   * The card type. Null until the number is first entered or loses focus,
   * then `'unknown'` while it matches no network.
   */
  readonly cardType = this.detectedType.asReadonly();

  /** The number as entered (grouped when formatting is on). */
  readonly number = computed(() => joinValues(this.valuesOf('number'), ''));
  /** The name; split name inputs are joined with a space. */
  readonly name = computed(() => joinValues(this.valuesOf('name'), ' '));
  /** The expiry without spaces, e.g. "12/30"; split inputs are joined with a slash. */
  readonly expiry = computed(() => expiryText(this.valuesOf('expiry')));
  readonly cvc = computed(() => joinValues(this.valuesOf('cvc'), ''));

  readonly validity: Signal<NgxCardValidity> = computed(() => {
    const { month, year } = parseExpiry(this.expiry());
    return {
      number: isValidCardNumber(this.number()),
      name: this.name() !== '',
      expiry: isValidExpiry(month, year),
      cvc: isValidCvc(this.cvc(), this.cardType()),
    };
  });

  /** Every field is valid. */
  readonly valid = computed(() => Object.values(this.validity()).every(Boolean));

  readonly focusedField = computed<NgxCardFieldKind | null>(
    () => this.fields().find((field) => field.focused())?.kind ?? null,
  );

  /** @internal Called by the field directives. */
  register(field: NgxCardFieldRef): void {
    this.fields.update((fields) => [...fields, field]);
  }

  /** @internal */
  unregister(field: NgxCardFieldRef): void {
    this.fields.update((fields) => fields.filter((f) => f !== field));
    // A removed number field takes its digits with it. Re-detect once the
    // removal is done, unless the whole form went with it.
    if (field.kind === 'number') {
      queueMicrotask(() => {
        if (!this.destroyed && untracked(this.detectedType) !== null) {
          this.detectCardType();
        }
      });
    }
  }

  /**
   * @internal Of exactly two fields of a kind (first and last name, month
   * and year), which one this is in document order; null otherwise.
   */
  splitPart(field: NgxCardFieldRef): 0 | 1 | null {
    const same = this.ordered(field.kind);
    if (same.length !== 2) {
      return null;
    }
    return same[0] === field ? 0 : 1;
  }

  /**
   * @internal Two expiry inputs are month and year, in document order;
   * otherwise each is a whole "MM / YY" expiry.
   */
  expiryRole(field: NgxCardFieldRef): 'single' | 'month' | 'year' {
    const part = this.splitPart(field);
    return part === null ? 'single' : part === 0 ? 'month' : 'year';
  }

  /**
   * @internal Called when the number changes or loses focus. Reports a new
   * type through `cardTypeChange` and a `card-type-changed` event on the
   * document, which 4.x consumers listened for.
   */
  detectCardType(): void {
    untracked(() => {
      const type = cardTypeOf(this.number()) ?? 'unknown';
      if (type === this.detectedType()) {
        return;
      }
      this.detectedType.set(type);
      this.cardTypeChange.emit(type);
      if (typeof CustomEvent === 'function') {
        this.document.dispatchEvent(new CustomEvent('card-type-changed', { detail: type }));
      }
    });
  }

  // Sorted on every read: fields register while their elements may still
  // be detached (an @if block), and document order is not a signal.
  private ordered(kind: NgxCardFieldKind): NgxCardFieldRef[] {
    return this.fields()
      .filter((field) => field.kind === kind)
      .sort(inDocumentOrder);
  }

  private valuesOf(kind: NgxCardFieldKind): string[] {
    return this.ordered(kind).map((field) => field.value());
  }
}
