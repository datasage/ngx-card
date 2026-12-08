// Harness configurations, shared by the 4.x and 5.x harness apps so both
// render the same form with the same options. Selected with ?variant=<name>.

export interface Variant {
  width?: number;
  formatting?: boolean;
  masks?: { cardNumber?: string | false };
  placeholders?: Partial<Record<'number' | 'name' | 'expiry' | 'cvc', string>>;
  messages?: Partial<Record<'validDate' | 'monthYear', string>>;
  /** First/last name and month/year inputs instead of single ones. */
  split?: boolean;
  /** Values present in the inputs before the card initialises. */
  prefill?: Partial<Record<'number' | 'name' | 'expiry' | 'cvc', string>>;
}

export const VARIANTS: Record<string, Variant> = {
  default: {},
  custom: {
    width: 350,
    placeholders: { name: 'Your Name', cvc: '***' },
    messages: { validDate: 'good\nthru', monthYear: 'mm/yy' },
  },
  masked: { masks: { cardNumber: '•' } },
  unformatted: { formatting: false },
  split: { split: true },
  prefilled: { prefill: { number: '4242424242424242', name: 'Jane Doe', expiry: '12/30', cvc: '123' } },
};

export function currentVariant(): Variant {
  const name = new URLSearchParams(location.search).get('variant') ?? 'default';
  const variant = VARIANTS[name];
  if (!variant) {
    throw new Error(`unknown parity variant: ${name}`);
  }
  return variant;
}
