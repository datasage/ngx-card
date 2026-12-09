import { describe, expect, it } from 'vitest';
import { isValidCardNumber, isValidCvc, isValidExpiry, luhnCheck, parseExpiry } from './validate';

const now = new Date(2026, 11, 8); // 8 December 2026

describe('luhnCheck', () => {
  it('accepts a number whose check digit is right and rejects one off by one', () => {
    expect(luhnCheck('4242424242424242')).toBe(true);
    expect(luhnCheck('4242424242424241')).toBe(false);
  });
});

describe('isValidCardNumber', () => {
  it('accepts a known network at one of its lengths, with or without spaces', () => {
    expect(isValidCardNumber('4242 4242 4242 4242')).toBe(true);
    expect(isValidCardNumber('378282246310005')).toBe(true);
  });

  it('rejects a wrong length, a failed Luhn check, letters and unknown networks', () => {
    expect(isValidCardNumber('4242 4242 4242 424')).toBe(false);
    expect(isValidCardNumber('4242424242424241')).toBe(false);
    expect(isValidCardNumber('4242a42424242424')).toBe(false);
    expect(isValidCardNumber('1234567812345670')).toBe(false);
  });

  it('skips the Luhn check for networks without one (unionpay)', () => {
    expect(luhnCheck('6200000000000001')).toBe(false);
    expect(isValidCardNumber('6200000000000001')).toBe(true);
  });
});

describe('parseExpiry', () => {
  it('reads "MM / YY" in the current century, and "MM/YYYY"', () => {
    expect(parseExpiry('12 / 30', now)).toEqual({ month: 12, year: 2030 });
    expect(parseExpiry('12/30', now)).toEqual({ month: 12, year: 2030 });
    expect(parseExpiry('01/2031', now)).toEqual({ month: 1, year: 2031 });
  });

  it('gives NaN for a missing part', () => {
    expect(parseExpiry('1', now)).toEqual({ month: 1, year: NaN });
    expect(parseExpiry('', now)).toEqual({ month: NaN, year: NaN });
  });
});

describe('isValidExpiry', () => {
  it('is valid through the last day of the expiry month', () => {
    expect(isValidExpiry(12, 2026, now)).toBe(true);
    expect(isValidExpiry(12, 2026, new Date(2026, 11, 31, 23, 59))).toBe(true);
    expect(isValidExpiry(12, 2026, new Date(2027, 0, 1))).toBe(false);
    expect(isValidExpiry(11, 2026, now)).toBe(false);
  });

  it('reads a two-digit year in the current century', () => {
    expect(isValidExpiry(1, 27, now)).toBe(true);
  });

  it('rejects month 0, month 13 and missing parts', () => {
    expect(isValidExpiry(0, 2030, now)).toBe(false);
    expect(isValidExpiry(13, 2030, now)).toBe(false);
    expect(isValidExpiry(NaN, 2030, now)).toBe(false);
    expect(isValidExpiry(12, NaN, now)).toBe(false);
  });
});

describe('isValidCvc', () => {
  it("uses the card type's CVC length", () => {
    expect(isValidCvc('123', 'visa')).toBe(true);
    expect(isValidCvc('1234', 'visa')).toBe(false);
    expect(isValidCvc('1234', 'amex')).toBe(true);
    expect(isValidCvc('123', 'amex')).toBe(false);
  });

  it('accepts three or four digits when the type is unknown', () => {
    for (const type of [null, undefined, 'unknown'] as const) {
      expect(isValidCvc('12', type)).toBe(false);
      expect(isValidCvc('123', type)).toBe(true);
      expect(isValidCvc('1234', type)).toBe(true);
      expect(isValidCvc('12345', type)).toBe(false);
    }
  });

  it('rejects anything but digits', () => {
    expect(isValidCvc('12a', null)).toBe(false);
    expect(isValidCvc('', null)).toBe(false);
  });
});
