// Input formatting. The results match what payment 2.4.7 (MIT, © Jesse
// Pollak) produced in 4.x for typed input, except that every insertion,
// typed or pasted, goes through the same per-network grouping:
// payment grouped a typed Diners Club number 4-4-4-2 and a pasted one 4-6-4.

import { networkForNumber } from './card-types';

const digitsOf = (value: string): string => value.replace(/\D/g, '');

/** The number's digits, cut to its network's longest length and grouped. */
export function formatCardNumber(value: string): string {
  const digits = digitsOf(value);
  const network = networkForNumber(digits);
  const maxLength = network ? network.length[network.length.length - 1] : 16;
  const num = digits.slice(0, maxLength);
  if (!network || network.format.global) {
    return (num.match(/\d{1,4}/g) ?? []).join(' ');
  }
  const groups = network.format.exec(num);
  return groups ? groups.slice(1).filter(Boolean).join(' ') : num;
}

/**
 * "MM / Y…" from up to six digits. A first digit of 2-9 is a month and is
 * padded; a lone 0 or 1 waits for the next digit. A one-digit month closed
 * by a slash ("1/", "1/30") is padded too, and what follows is the year.
 */
export function formatExpiry(value: string): string {
  const shortMonth = /^\D*([1-9])\s*\/(.*)$/.exec(value);
  if (shortMonth) {
    return `0${shortMonth[1]} / ${digitsOf(shortMonth[2]).slice(0, 4)}`;
  }
  const digits = digitsOf(value).slice(0, 6);
  if (digits.length === 0) {
    return '';
  }
  if (digits.length === 1) {
    return digits === '0' || digits === '1' ? digits : `0${digits} / `;
  }
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
}

/** The month input of a split expiry: two digits, a first digit of 2-9 padded. */
export function formatExpiryMonth(value: string): string {
  const digits = digitsOf(value).slice(0, 2);
  return /^[2-9]$/.test(digits) ? `0${digits}` : digits;
}

/** The year input of a split expiry: up to four digits. */
export function formatExpiryYear(value: string): string {
  return digitsOf(value).slice(0, 4);
}

export function formatCvc(value: string): string {
  return digitsOf(value).slice(0, 4);
}

/**
 * Where the caret goes in a formatted value: after the same number of
 * digits as preceded it in the raw value, or at the end once every digit
 * is behind it (so a trailing " / " does not trap it). Digits the format
 * added (a padded month's 0) come before the digit typed, so before the caret.
 */
export function caretAfterFormat(raw: string, rawCaret: number, formatted: string): number {
  let digitsBefore = digitsOf(raw.slice(0, rawCaret)).length;
  const added = digitsOf(formatted).length - digitsOf(raw).length;
  if (added > 0 && digitsBefore > 0) {
    digitsBefore += added;
  }
  if (digitsBefore >= digitsOf(formatted).length) {
    return formatted.length;
  }
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (seen === digitsBefore) {
      return i;
    }
    if (/\d/.test(formatted[i])) {
      seen++;
    }
  }
  return formatted.length;
}

/**
 * Backspace at the end of a single expiry input, as payment did: through
 * the separator and the digit before it ("12 / " → "1"), or the separator
 * with the year digit after it ("12 / 3" → "12"). Null: delete normally.
 */
export function expiryBackspace(value: string): string | null {
  if (/\d(\s|\/)+$/.test(value)) {
    return value.replace(/\d(\s|\/)*$/, '');
  }
  if (/\s\/\s?\d?$/.test(value)) {
    return value.replace(/\s\/\s?\d?$/, '');
  }
  return null;
}

/**
 * Backspace right after a group separator in a card number removes the
 * digit before it too, so the caret does not stall on the space.
 * Null: delete normally.
 */
export function cardNumberBackspace(value: string, caret: number): { value: string; caret: number } | null {
  if (caret >= 2 && /\s/.test(value[caret - 1]) && /\d/.test(value[caret - 2])) {
    return { value: value.slice(0, caret - 2) + value.slice(caret), caret: caret - 2 };
  }
  return null;
}
