import { afterNextRender, computed, DestroyRef, Directive, ElementRef, inject, signal, untracked } from '@angular/core';
import { NgxCardFieldRef, NgxCardForm } from './card-form';
import {
  cardNumberBackspace,
  caretAfterFormat,
  expiryBackspace,
  formatCardNumber,
  formatCvc,
  formatExpiry,
  formatExpiryMonth,
  formatExpiryYear,
} from './engine/format';
import { NgxCardFieldKind } from './types';

const digitCount = (value: string): number => value.replace(/\D/g, '').length;

/**
 * Shared behaviour of the field directives. Each acts on its native
 * `<input>`, so it works alongside reactive forms, template-driven forms or
 * none:
 *
 * - formats what is typed, pasted or autofilled, and announces the result
 *   with an `input` event so form controls receive the formatted value;
 * - follows values written by code or forms (which set `value` without an
 *   event) and formats them in the input; the control keeps the value it
 *   was given until the user edits it;
 * - reports its value and focus to the enclosing `ngxCardForm` and carries
 *   `jp-card-valid` / `jp-card-invalid` like 4.x;
 * - gives the input its `cc-*` autocomplete token (WCAG 1.3.5, Identify
 *   Input Purpose) unless it has an autocomplete attribute of its own.
 */
@Directive({
  host: {
    '(focus)': 'onFocus()',
    '(blur)': 'onBlur()',
    '(beforeinput)': 'onBeforeInput($event)',
    '(input)': 'onInput($event)',
    '(compositionend)': 'onCompositionEnd()',
    '[class.jp-card-valid]': 'valid()',
    '[class.jp-card-invalid]': '!valid()',
  },
})
export abstract class NgxCardField implements NgxCardFieldRef {
  abstract readonly kind: NgxCardFieldKind;

  readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  protected readonly form: NgxCardForm;

  private readonly currentValue = signal('');
  private readonly hasFocus = signal(false);
  readonly value = this.currentValue.asReadonly();
  readonly focused = this.hasFocus.asReadonly();

  protected readonly valid = computed(() => this.form.validity()[this.kind]);

  private nativeValue: PropertyDescriptor | undefined;
  private dispatching = false;

  constructor() {
    const form = inject(NgxCardForm, { optional: true });
    if (!form) {
      throw new Error(`[${this.selectorName()}] must be inside an element with ngxCardForm.`);
    }
    this.form = form;
    form.register(this);
    this.followProgrammaticWrites();
    inject(DestroyRef).onDestroy(() => {
      form.unregister(this);
      if (this.nativeValue) {
        delete (this.element as { value?: string }).value;
      }
    });
    // A static value attribute is already in place; read it once the form's
    // inputs (formatting) are set. By then every field of the first render
    // has registered, so split fields know their part.
    afterNextRender(() => {
      this.syncFromElement();
      if (!this.element.hasAttribute('autocomplete')) {
        this.element.setAttribute('autocomplete', this.autocompleteToken());
      }
    });
  }

  /** Formats inserted text. Fields that do not format return it unchanged. */
  protected abstract format(value: string): string;

  /** The autocomplete token browsers and password managers fill this field by. */
  protected abstract autocompleteToken(): string;

  /** Whether deletions are re-formatted too (not where it would re-add a separator). */
  protected formatsDeletions(): boolean {
    return true;
  }

  /** A replacement for a collapsed Backspace at `caret`, or null to delete normally. */
  protected backspace?(value: string, caret: number): { value: string; caret: number } | null;

  protected formats(): boolean {
    return this.form.formatting() && this.kind !== 'name';
  }

  protected onFocus(): void {
    this.hasFocus.set(true);
  }

  protected onBlur(): void {
    this.hasFocus.set(false);
    if (this.kind === 'number') {
      this.form.detectCardType();
    }
  }

  protected onBeforeInput(event: InputEvent): void {
    if (!this.formats() || event.isComposing) {
      return;
    }
    const value = this.read();
    const start = this.element.selectionStart ?? value.length;
    const end = this.element.selectionEnd ?? start;

    if (event.inputType === 'deleteContentBackward' && start === end) {
      const result = this.backspace?.(value, start);
      if (result) {
        event.preventDefault();
        this.apply(result.value, result.caret, event.inputType, null);
      }
      return;
    }
    if (!event.inputType.startsWith('insert')) {
      return;
    }
    const data = event.data ?? event.dataTransfer?.getData('text/plain') ?? null;
    if (data === null) {
      return;
    }
    const raw = value.slice(0, start) + data + value.slice(end);
    const formatted = this.format(raw);
    event.preventDefault();
    // A typed character that does not fit (past the length) is rejected,
    // as in 4.x; pasted text is cut to fit instead.
    if (data.length === 1 && digitCount(formatted) < digitCount(raw)) {
      return;
    }
    if (formatted !== value) {
      this.apply(formatted, caretAfterFormat(raw, start + data.length, formatted), event.inputType, data);
    }
  }

  protected onInput(event: Event): void {
    if (this.dispatching || (event as InputEvent).isComposing) {
      return;
    }
    // Input the browser applied itself: execCommand, autofill (often a
    // plain Event), deletions.
    const inputType = (event as InputEvent).inputType ?? '';
    const insertion = inputType === '' || inputType.startsWith('insert');
    if (this.formats() && (insertion || this.formatsDeletions())) {
      this.reformat(inputType || 'insertReplacementText');
      return;
    }
    this.setValue(this.read());
  }

  protected onCompositionEnd(): void {
    if (this.formats()) {
      this.reformat('insertCompositionText');
    }
  }

  private reformat(inputType: string): void {
    const value = this.read();
    const formatted = this.format(value);
    if (formatted === value) {
      this.setValue(value);
      return;
    }
    const caret = this.element.selectionStart ?? value.length;
    this.apply(formatted, caretAfterFormat(value, caret, formatted), inputType, null);
  }

  /** Writes a value the field produced, places the caret and announces it. */
  private apply(value: string, caret: number, inputType: string, data: string | null): void {
    this.write(value);
    if (this.element.ownerDocument.activeElement === this.element) {
      try {
        this.element.setSelectionRange(caret, caret);
      } catch {
        // Input types without a selection (e.g. number) do not support it.
      }
    }
    this.setValue(value);
    this.dispatching = true;
    try {
      this.element.dispatchEvent(new InputEvent('input', { bubbles: true, inputType, data }));
    } finally {
      this.dispatching = false;
    }
  }

  private setValue(value: string): void {
    if (value === untracked(this.currentValue)) {
      return;
    }
    this.currentValue.set(value);
    if (this.kind === 'number') {
      this.form.detectCardType();
    }
  }

  private syncFromElement(): void {
    untracked(() => {
      const value = this.read();
      const formatted = this.formats() ? this.format(value) : value;
      if (formatted !== value) {
        this.write(formatted);
      }
      this.setValue(formatted);
    });
  }

  // Forms and code set `value` as a property, which fires no event. An own
  // accessor on this element sees those writes; it is removed on destroy.
  private followProgrammaticWrites(): void {
    let proto: object | null = Object.getPrototypeOf(this.element);
    let descriptor: PropertyDescriptor | undefined;
    while (proto && !(descriptor = Object.getOwnPropertyDescriptor(proto, 'value'))) {
      proto = Object.getPrototypeOf(proto);
    }
    const { get, set } = descriptor ?? {};
    if (!descriptor || !get || !set) {
      return;
    }
    this.nativeValue = descriptor;
    const element = this.element;
    Object.defineProperty(element, 'value', {
      configurable: true,
      enumerable: descriptor.enumerable,
      get: () => get.call(element),
      set: (value: string) => {
        set.call(element, value);
        this.syncFromElement();
      },
    });
  }

  private read(): string {
    return this.nativeValue ? this.nativeValue.get!.call(this.element) : this.element.value;
  }

  private write(value: string): void {
    if (this.nativeValue) {
      this.nativeValue.set!.call(this.element, value);
    } else {
      this.element.value = value;
    }
  }

  private selectorName(): string {
    return `ngxCard${this.kind[0].toUpperCase()}${this.kind.slice(1)}`;
  }
}

// inputmode is a static host attribute, so one set on the input itself wins.

/** The card number: digits only, grouped per network, cut to the network's length. */
@Directive({ selector: '[ngxCardNumber]', host: { inputmode: 'numeric' } })
export class NgxCardNumber extends NgxCardField {
  get kind(): NgxCardFieldKind {
    return 'number';
  }

  protected format(value: string): string {
    return formatCardNumber(value);
  }

  protected autocompleteToken(): string {
    return 'cc-number';
  }

  protected override backspace(value: string, caret: number) {
    return cardNumberBackspace(value, caret);
  }
}

/** The cardholder's name. Two of them are first and last name, joined with a space. */
@Directive({ selector: '[ngxCardName]' })
export class NgxCardName extends NgxCardField {
  get kind(): NgxCardFieldKind {
    return 'name';
  }

  protected format(value: string): string {
    return value;
  }

  protected autocompleteToken(): string {
    const part = this.form.splitPart(this);
    return part === null ? 'cc-name' : part === 0 ? 'cc-given-name' : 'cc-family-name';
  }
}

/** The expiry as "MM / YY". Two of them are month and year, in document order. */
@Directive({ selector: '[ngxCardExpiry]', host: { inputmode: 'numeric' } })
export class NgxCardExpiry extends NgxCardField {
  get kind(): NgxCardFieldKind {
    return 'expiry';
  }

  protected format(value: string): string {
    switch (this.form.expiryRole(this)) {
      case 'month':
        return formatExpiryMonth(value);
      case 'year':
        return formatExpiryYear(value);
      default:
        return formatExpiry(value);
    }
  }

  protected autocompleteToken(): string {
    switch (this.form.expiryRole(this)) {
      case 'month':
        return 'cc-exp-month';
      case 'year':
        return 'cc-exp-year';
      default:
        return 'cc-exp';
    }
  }

  protected override formatsDeletions(): boolean {
    return this.form.expiryRole(this) === 'year';
  }

  protected override backspace(value: string, caret: number) {
    if (this.form.expiryRole(this) !== 'single' || caret !== value.length) {
      return null;
    }
    const result = expiryBackspace(value);
    return result === null ? null : { value: result, caret: result.length };
  }
}

/** The security code: up to four digits. */
@Directive({ selector: '[ngxCardCvc]', host: { inputmode: 'numeric' } })
export class NgxCardCvc extends NgxCardField {
  get kind(): NgxCardFieldKind {
    return 'cvc';
  }

  protected format(value: string): string {
    return formatCvc(value);
  }

  protected autocompleteToken(): string {
    return 'cc-csc';
  }
}
