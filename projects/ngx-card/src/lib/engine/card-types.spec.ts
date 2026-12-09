import { describe, expect, it } from 'vitest';
import { cardTypeOf, networkForNumber } from './card-types';

describe('cardTypeOf', () => {
  // Test numbers from the networks' published samples; the parity suite
  // checks the same detections against 4.x in a browser.
  it.each([
    ['378282246310005', 'amex'],
    ['5019717010103742', 'dankort'],
    ['30569309025904', 'dinersclub'],
    ['6011111111111117', 'discover'],
    ['6362970000457013', 'elo'],
    ['6062825624254001', 'hipercard'],
    ['3530111333300000', 'jcb'],
    ['6771798021000008', 'laser'],
    ['6759649826438453', 'maestro'],
    ['5555555555554444', 'mastercard'],
    ['2221000000000009', 'mastercard'],
    ['2200000000000004', 'mir'],
    ['9792030000000000', 'troy'],
    ['6200000000000005', 'unionpay'],
    ['4026000000000002', 'visaelectron'],
    ['4242424242424242', 'visa'],
  ])('detects %s as %s', (number, type) => {
    expect(cardTypeOf(number)).toBe(type);
  });

  it('ignores spaces and other separators', () => {
    expect(cardTypeOf('3782 822463 10005')).toBe('amex');
  });

  it('prefers the longest matching prefix', () => {
    // maestro matches "50", dankort "5019"; visa matches "4", visaelectron "4026".
    expect(cardTypeOf('5019')).toBe('dankort');
    expect(cardTypeOf('4026')).toBe('visaelectron');
    // elo's "5067xx" beats maestro's "50"; maestro's "6007" beats hipercard's "60".
    expect(cardTypeOf('506700')).toBe('elo');
    expect(networkForNumber('6007')?.type).toBe('maestro');
    // discover's "622" beats unionpay's "62"; maestro's "6220" beats both.
    expect(cardTypeOf('6221')).toBe('discover');
    expect(cardTypeOf('6220')).toBe('maestro');
  });

  it('is null for an empty or unmatched number', () => {
    expect(cardTypeOf('')).toBeNull();
    expect(cardTypeOf('1234')).toBeNull();
  });

  it('detects mir only on a complete number, as payment did', () => {
    expect(cardTypeOf('220000')).toBeNull();
  });
});
