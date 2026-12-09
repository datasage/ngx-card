import {
  AfterViewInit,
  booleanAttribute,
  contentChildren,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { from } from 'rxjs';
import type { CardJsModule } from './card.types';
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

// Input transforms. Their parameter types are the exported aliases so
// consumers see named types for what the inputs accept.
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
  readonly container = input<string | HTMLElement>();
  readonly width = input<number | undefined, unknown>(undefined, {
    alias: 'card-width',
    transform: numberAttribute,
  });
  readonly masks = input<Record<string, unknown>>();
  readonly formatting = input(true, { transform: booleanAttribute });
  readonly debug = input(false, { transform: booleanAttribute });
  readonly messages = input(withDefaultMessages(undefined), { transform: withDefaultMessages });
  readonly placeholders = input(withDefaultPlaceholders(undefined), {
    transform: withDefaultPlaceholders,
  });

  readonly numbers = contentChildren(NgxCardNumberTemplate, { descendants: true });
  readonly names = contentChildren(NgxCardNameTemplate, { descendants: true });
  readonly expiries = contentChildren(NgxCardExpiryTemplate, { descendants: true });
  readonly cvcs = contentChildren(NgxCardCvcTemplate, { descendants: true });

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  ngAfterViewInit(): void {
    ensureCardJsGlobal();
    // If the directive is destroyed before card.js has loaded, the
    // subscription is already gone and no card is created.
    from(
      // @ts-expect-error card.js ships no types; ./card.types describes the part used here.
      import('card') as Promise<CardJsModule>,
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(({ default: Card }) => {
      const card = new Card({
        form: this.element.nativeElement,
        container: this.container(),
        width: this.width(),
        formSelectors: {
          numberInput: this.selectorsFor(this.numbers()),
          expiryInput: this.selectorsFor(this.expiries()),
          cvcInput: this.selectorsFor(this.cvcs()),
          nameInput: this.selectorsFor(this.names()),
        },
        formatting: this.formatting(),
        messages: this.messages(),
        placeholders: this.placeholders(),
        masks: this.masks(),
        debug: this.debug(),
      });
      this.destroyRef.onDestroy(() => card.destroy?.());
    });
  }

  private selectorsFor(list: readonly NgxCardFieldTemplate[]): string {
    return list
      .map(
        (tpl) =>
          `${tpl.elementRef.nativeElement.tagName.toLowerCase()}[name="${tpl.name}"]`,
      )
      .join(', ');
  }
}
