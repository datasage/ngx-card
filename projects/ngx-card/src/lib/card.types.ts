// The part of card.js the directive uses. card.js ships no types. These
// are internal: no public type refers to them, so they are not in the
// published typings.

export interface CardJsOptions {
  form: HTMLElement;
  container?: string | HTMLElement;
  width?: number;
  formSelectors: {
    numberInput: string;
    expiryInput: string;
    cvcInput: string;
    nameInput: string;
  };
  formatting?: boolean;
  messages?: {
    validDate?: string;
    monthYear?: string;
  };
  placeholders?: {
    number?: string;
    name?: string;
    expiry?: string;
    cvc?: string;
  };
  masks?: Record<string, unknown>;
  debug?: boolean;
}

export interface CardJs {
  destroy?(): void;
}

export interface CardJsModule {
  default: new (options: CardJsOptions) => CardJs;
}
