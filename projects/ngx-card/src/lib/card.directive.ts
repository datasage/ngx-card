import {
  AfterViewInit,
  booleanAttribute,
  ContentChildren,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  Input,
  numberAttribute,
  QueryList,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { from } from 'rxjs';
import './card.types';
import {
  NgxCardCvcTemplate,
  NgxCardExpiryTemplate,
  NgxCardFieldTemplate,
  NgxCardNameTemplate,
  NgxCardNumberTemplate,
} from './field-templates.directive';

export interface NgxCardMessages {
  validDate: string;
  monthYear: string;
}

export interface NgxCardPlaceholders {
  number: string;
  name: string;
  expiry: string;
  cvc: string;
}

const DEFAULT_PLACEHOLDERS: NgxCardPlaceholders = {
  number: '•••• •••• •••• ••••',
  name: 'Full Name',
  expiry: '••/••',
  cvc: '•••',
};

const DEFAULT_MESSAGES: NgxCardMessages = {
  validDate: 'valid\nthru',
  monthYear: 'month/year',
};

/** Accepted by `[messages]`; omitted keys fall back to the defaults. */
export type NgxCardMessagesInput = Partial<NgxCardMessages> | null | undefined;

/** Accepted by `[placeholders]`; omitted keys fall back to the defaults. */
export type NgxCardPlaceholdersInput = Partial<NgxCardPlaceholders> | null | undefined;

// Input transforms. Their parameter types are named aliases because the
// Angular 16 compiler copies them into the .d.ts and cannot emit an
// import for a global like Partial (NG3004).
function withDefaultMessages(value: NgxCardMessagesInput): NgxCardMessages {
  return { ...DEFAULT_MESSAGES, ...(value ?? {}) };
}

function withDefaultPlaceholders(value: NgxCardPlaceholdersInput): NgxCardPlaceholders {
  return { ...DEFAULT_PLACEHOLDERS, ...(value ?? {}) };
}

// card.js (compiled from CoffeeScript) references `global` at module top
// level. Browsers don't define `global`. Set it before card.js evaluates.
function ensureCardJsGlobal(): void {
  const g = globalThis as { global?: unknown };
  if (typeof g.global === 'undefined') {
    g.global = globalThis;
  }
}

@Directive({ selector: '[ngxCard],[card]', standalone: true })
export class NgxCard implements AfterViewInit {
  @Input() container?: string | HTMLElement;
  @Input({ alias: 'card-width', transform: numberAttribute }) width?: number;
  @Input() masks?: Record<string, unknown>;
  @Input({ transform: booleanAttribute }) formatting = true;
  @Input({ transform: booleanAttribute }) debug = false;
  @Input({ transform: withDefaultMessages }) messages = withDefaultMessages(undefined);
  @Input({ transform: withDefaultPlaceholders }) placeholders = withDefaultPlaceholders(undefined);

  @ContentChildren(NgxCardNumberTemplate, { descendants: true })
  numbers!: QueryList<NgxCardNumberTemplate>;

  @ContentChildren(NgxCardNameTemplate, { descendants: true })
  names!: QueryList<NgxCardNameTemplate>;

  @ContentChildren(NgxCardExpiryTemplate, { descendants: true })
  expiries!: QueryList<NgxCardExpiryTemplate>;

  @ContentChildren(NgxCardCvcTemplate, { descendants: true })
  cvcs!: QueryList<NgxCardCvcTemplate>;

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  ngAfterViewInit(): void {
    ensureCardJsGlobal();
    // If the directive is destroyed before card.js has loaded, the
    // subscription is already gone and no card is created.
    from(import('card')).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(({ default: Card }) => {
      const card = new Card({
        form: this.element.nativeElement,
        container: this.container,
        width: this.width,
        formSelectors: {
          numberInput: this.selectorsFor(this.numbers),
          expiryInput: this.selectorsFor(this.expiries),
          cvcInput: this.selectorsFor(this.cvcs),
          nameInput: this.selectorsFor(this.names),
        },
        formatting: this.formatting,
        messages: this.messages,
        placeholders: this.placeholders,
        masks: this.masks,
        debug: this.debug,
      });
      this.destroyRef.onDestroy(() => card.destroy?.());
    });
  }

  private selectorsFor(list: QueryList<NgxCardFieldTemplate>): string {
    return list
      .map(
        (tpl) =>
          `${tpl.elementRef.nativeElement.tagName.toLowerCase()}[name="${tpl.name}"]`,
      )
      .join(', ');
  }
}
