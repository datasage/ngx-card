import { describe, expect, it } from 'vitest';
import {
  cardNumberBackspace,
  caretAfterFormat,
  expiryBackspace,
  formatCardNumber,
  formatCvc,
  formatExpiry,
  formatExpiryMonth,
  formatExpiryYear,
} from './format';

describe('formatCardNumber', () => {
  it('groups by four for most networks', () => {
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('42424')).toBe('4242 4');
  });

  it("uses the network's own groups for amex and diners club", () => {
    expect(formatCardNumber('378282246310005')).toBe('3782 822463 10005');
    expect(formatCardNumber('37828')).toBe('3782 8');
    expect(formatCardNumber('30569309025904')).toBe('3056 930902 5904');
  });

  it("cuts the number to its network's longest length, or 16 when unknown", () => {
    expect(formatCardNumber('42424242424242424242')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('3782822463100059')).toBe('3782 822463 10005');
    expect(formatCardNumber('12345678123456781234')).toBe('1234 5678 1234 5678');
  });

  it('drops everything but digits', () => {
    expect(formatCardNumber('4242-4242 a4242')).toBe('4242 4242 4242');
    expect(formatCardNumber('')).toBe('');
  });
});

describe('formatExpiry', () => {
  it.each([
    ['', ''],
    ['0', '0'],
    ['1', '1'],
    ['2', '02 / '],
    ['1/', '01 / '],
    ['0/', '0'],
    ['12', '12 / '],
    ['123', '12 / 3'],
    ['1230', '12 / 30'],
    ['12/30', '12 / 30'],
    ['12 / 2030', '12 / 2030'],
    ['1220301', '12 / 2030'],
    // A one-digit month closed by a slash, as pasted or written by code.
    ['1/30', '01 / 30'],
    ['3 / 2030', '03 / 2030'],
  ])('formats %j as %j', (input, output) => {
    expect(formatExpiry(input)).toBe(output);
  });
});

describe('split expiry', () => {
  it('pads a month that can only be one digit, and keeps two digits', () => {
    expect(formatExpiryMonth('3')).toBe('03');
    expect(formatExpiryMonth('1')).toBe('1');
    expect(formatExpiryMonth('0')).toBe('0');
    expect(formatExpiryMonth('123')).toBe('12');
  });

  it('keeps four year digits', () => {
    expect(formatExpiryYear('20301')).toBe('2030');
    expect(formatExpiryYear('3a0')).toBe('30');
  });
});

describe('formatCvc', () => {
  it('keeps four digits', () => {
    expect(formatCvc('12a345')).toBe('1234');
  });
});

describe('caretAfterFormat', () => {
  it('keeps the caret after the same digits when separators move', () => {
    // "1" typed after the fifth digit of "4242 4242"
    expect(caretAfterFormat('4242 14242', 6, '4242 1424 2')).toBe(6);
    // "1" typed after the third digit: the caret follows it, before the new space
    expect(caretAfterFormat('42412 4242', 4, '4241 2424 2')).toBe(4);
  });

  it('goes to the end once every digit is before it, past a trailing separator', () => {
    expect(caretAfterFormat('12', 2, '12 / ')).toBe(5);
    // A padded month: the added 0 is before the caret too.
    expect(caretAfterFormat('2', 1, '02 / ')).toBe(5);
    expect(caretAfterFormat('3', 1, '03')).toBe(2);
    expect(caretAfterFormat('1/30', 4, '01 / 30')).toBe(7);
    expect(caretAfterFormat('42424', 5, '4242 4')).toBe(6);
  });

  it('stays at the start before any digit', () => {
    expect(caretAfterFormat('4242', 0, '4242')).toBe(0);
  });
});

describe('expiryBackspace', () => {
  // 4.x: "12 / 3" → "12" → "1" → "" in the golden run.
  it('removes the separator and the year digit after it', () => {
    expect(expiryBackspace('12 / 3')).toBe('12');
  });

  it('removes a trailing separator with the digit before it', () => {
    expect(expiryBackspace('12 / ')).toBe('1');
    expect(expiryBackspace('02 / ')).toBe('0');
  });

  it('leaves other deletions to the browser', () => {
    expect(expiryBackspace('12 / 30')).toBeNull();
    expect(expiryBackspace('12')).toBeNull();
    expect(expiryBackspace('')).toBeNull();
  });
});

describe('cardNumberBackspace', () => {
  it('removes a separator with the digit before it', () => {
    expect(cardNumberBackspace('4242 ', 5)).toEqual({ value: '424', caret: 3 });
    expect(cardNumberBackspace('4242 4242', 5)).toEqual({ value: '4244242', caret: 3 });
  });

  it('leaves other deletions to the browser', () => {
    expect(cardNumberBackspace('4242 4', 6)).toBeNull();
    expect(cardNumberBackspace('4242', 4)).toBeNull();
    expect(cardNumberBackspace(' ', 1)).toBeNull();
  });
});
