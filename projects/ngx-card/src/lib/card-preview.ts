import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  numberAttribute,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { NgxCardForm, NgxCardValidity } from './card-form';
import { maskCardNumber } from './engine/display';
import { NgxCardMasks, withDefaultMasks, withDefaultMessages, withDefaultPlaceholders } from './types';

const NO_VALIDITY: NgxCardValidity = { number: false, name: false, expiry: false, cvc: false };

/**
 * The animated card. Shows the `ngxCardForm` passed in `[for]`, or the one
 * it is nested in. Markup, class names and styles are card.js's, so
 * existing `jp-card-*` style overrides still apply.
 *
 * It is hidden from assistive technology: it repeats what the inputs hold,
 * with logo names and card.js's fine print around it, so screen readers
 * use the inputs (which the app labels) instead.
 */
@Component({
  selector: 'ngx-card-preview',
  templateUrl: './card-preview.html',
  styleUrl: './card-preview.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class NgxCardPreview {
  /** The form to show. Defaults to the `ngxCardForm` this preview is inside. */
  readonly for = input<NgxCardForm | null | undefined>(undefined);
  /** Width in pixels; the card is scaled from its natural 350px. */
  readonly width = input<number | undefined, unknown>(undefined, {
    alias: 'card-width',
    transform: numberAttribute,
  });
  readonly placeholders = input(withDefaultPlaceholders(undefined), { transform: withDefaultPlaceholders });
  readonly messages = input(withDefaultMessages(undefined), { transform: withDefaultMessages });
  readonly masks = input<NgxCardMasks, NgxCardMasks | null | undefined>({}, { transform: withDefaultMasks });

  private readonly parent = inject(NgxCardForm, { optional: true });
  private readonly container = viewChild.required<ElementRef<HTMLElement>>('container');
  private readonly safari = isSafari(inject(DOCUMENT).defaultView?.navigator?.userAgent);

  protected readonly form = computed(() => this.for() ?? this.parent);
  protected readonly validity = computed(() => this.form()?.validity() ?? NO_VALIDITY);
  protected readonly focused = computed(() => this.form()?.focusedField() ?? null);

  protected readonly cardClasses = computed(() => {
    const type = this.form()?.cardType();
    return {
      [`jp-card-${type}`]: !!type,
      'jp-card-identified': !!type && type !== 'unknown',
      'jp-card-flipped': this.focused() === 'cvc',
      'jp-card-safari': this.safari,
    };
  });

  protected readonly numberText = computed(() => {
    const value = this.form()?.number() ?? '';
    const mask = this.masks().cardNumber;
    return (mask ? maskCardNumber(value, mask) : value) || this.placeholders().number;
  });
  protected readonly nameText = computed(() => this.form()?.name() || this.placeholders().name);
  protected readonly expiryText = computed(() => this.form()?.expiry() || this.placeholders().expiry);
  protected readonly cvcText = computed(() => this.form()?.cvc() || this.placeholders().cvc);

  constructor() {
    // As card.js: scale(width / the container's laid-out width).
    afterRenderEffect(() => {
      const width = this.width();
      const container = this.container().nativeElement;
      if (!width) {
        container.style.transform = '';
        return;
      }
      const base = container.clientWidth || parseInt(getComputedStyle(container).width, 10);
      container.style.transform = `scale(${width / base})`;
    });
  }
}

// card.css has Safari-specific rules keyed to this class; card.js set it the same way.
function isSafari(userAgent: string | undefined): boolean {
  const ua = (userAgent ?? '').toLowerCase();
  return ua.includes('safari') && !ua.includes('chrome');
}
