import { describe, expect, it } from 'vitest';
import { expirySeparator, expiryText, joinValues, maskCardNumber } from './display';

describe('joinValues', () => {
  it('joins with the separator', () => {
    expect(joinValues(['Jane', 'Doe'], ' ')).toBe('Jane Doe');
    expect(joinValues(['4242 4242'], '')).toBe('4242 4242');
  });

  it('treats a result that is only the separator as empty', () => {
    expect(joinValues(['', ''], ' ')).toBe('');
    expect(joinValues([], '')).toBe('');
  });
});

describe('expiry text', () => {
  it('adds a slash once the month has two characters or a year exists', () => {
    expect(expirySeparator(['12', ''])).toBe('/');
    expect(expirySeparator(['1', '3'])).toBe('/');
    expect(expirySeparator(['1', ''])).toBe('');
  });

  it('removes spaces and treats a lone 0 as empty', () => {
    expect(expiryText(['12 / 30'])).toBe('12/30');
    expect(expiryText(['12', '30'])).toBe('12/30');
    expect(expiryText(['0'])).toBe('');
    expect(expiryText(['1', ''])).toBe('1');
  });
});

describe('maskCardNumber', () => {
  it('masks all groups but the last once there are three', () => {
    expect(maskCardNumber('4242 4242 4242 4242', '•')).toBe('•••• •••• •••• 4242');
    expect(maskCardNumber('3782 822463 10005', '*')).toBe('**** ****** 10005');
  });

  it('masks every digit while there are fewer than three groups', () => {
    expect(maskCardNumber('4242 42', '•')).toBe('•••• ••');
  });
});
