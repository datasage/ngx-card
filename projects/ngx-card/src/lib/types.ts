export type { NgxCardType } from './engine/card-types';

/** The four parts of a card a field can hold. */
export type NgxCardFieldKind = 'number' | 'name' | 'expiry' | 'cvc';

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

export interface NgxCardMasks {
  /** Replaces the number's digits in the preview, all but the last group's. */
  cardNumber?: string | false;
}

/** Accepted by `[messages]`; omitted keys fall back to the defaults. */
export type NgxCardMessagesInput = Partial<NgxCardMessages> | null | undefined;

/** Accepted by `[placeholders]`; omitted keys fall back to the defaults. */
export type NgxCardPlaceholdersInput = Partial<NgxCardPlaceholders> | null | undefined;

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

// Input transforms. Their parameter types are the exported aliases so
// consumers see named types for what the inputs accept.
export function withDefaultMessages(value: NgxCardMessagesInput): NgxCardMessages {
  return { ...DEFAULT_MESSAGES, ...(value ?? {}) };
}

export function withDefaultPlaceholders(value: NgxCardPlaceholdersInput): NgxCardPlaceholders {
  return { ...DEFAULT_PLACEHOLDERS, ...(value ?? {}) };
}

export function withDefaultMasks(value: NgxCardMasks | null | undefined): NgxCardMasks {
  return value ?? {};
}
