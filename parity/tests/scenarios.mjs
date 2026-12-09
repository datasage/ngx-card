// Scenarios the reference and candidate builds are both driven through.
// Each step runs on both pages; the pages are compared after every step.
//
// Step forms:
//   { type: [field, text] }    key-by-key typing (keydown/keypress/input/keyup)
//   { press: [field, key] }    one key, e.g. 'Backspace'
//   { focus: field } / { blur: field }
//   { paste: [field, text] }   a paste event, then the text inserted at the caret
//   { autofill: [field, text] } value set programmatically, then input + change
//
// Fields are element ids: number, name, expiry, cvc, and for the split
// variant first-name, last-name, expiry-month, expiry-year.

import { VARIANT_NAMES } from './variant-names.mjs';

// One sample per network payment recognises (first match wins in its list).
export const NETWORK_SAMPLES = {
  amex: '378282246310005',
  dankort: '5019717010103742',
  dinersclub: '30569309025904',
  discover: '6011111111111117',
  elo: '6362970000457013',
  hipercard: '6062826786276634',
  jcb: '3530111333300000',
  laser: '6771798021000008',
  maestro: '6759649826438453',
  mastercard: '5555555555554444',
  'mastercard-2-series': '2223003122003222',
  mir: '2200000000000004',
  troy: '9792030000000000',
  unionpay: '6200000000000005',
  visaelectron: '4917300800000000',
  visa: '4242424242424242',
};

const scenarios = [];
const add = (name, variant, steps) => scenarios.push({ name, variant, steps });

for (const variant of VARIANT_NAMES) {
  add(`initial render (${variant})`, variant, []);
}

for (const [network, number] of Object.entries(NETWORK_SAMPLES)) {
  add(`network ${network}`, 'default', [{ focus: 'number' }, { type: ['number', number] }, { blur: 'number' }]);
}

add('number: card type follows the prefix as it is typed and erased', 'default', [
  { type: ['number', '3'] },
  { type: ['number', '7'] },
  { press: ['number', 'Backspace'] },
  { press: ['number', 'Backspace'] },
  { type: ['number', '5'] },
  { type: ['number', '1'] },
  { press: ['number', 'Backspace'] },
  { press: ['number', 'Backspace'] },
  { type: ['number', '4'] },
  { press: ['number', 'Backspace'] },
]);
add('number: non-digits are rejected', 'default', [{ type: ['number', '42a42 b-42/42x4242'] }]);
add('number: visa stops at its maximum length', 'default', [{ type: ['number', '42424242424242424242'] }]);
add('number: amex groups 4-6-5 and stops at 15', 'default', [{ type: ['number', '37828224631000512'] }]);
add('number: dinersclub groups 4-6-4', 'default', [{ type: ['number', '3056930902590412'] }]);
add('number: backspace across a group boundary', 'default', [
  { type: ['number', '42424242'] },
  { press: ['number', 'Backspace'] },
  { press: ['number', 'Backspace'] },
  { press: ['number', 'Backspace'] },
]);
add('number: invalid Luhn', 'default', [{ type: ['number', '4242424242424241'] }, { blur: 'number' }]);
add('number: paste a formatted number', 'default', [{ paste: ['number', '4242 4242 4242 4242'] }]);
add('number: autofill', 'default', [{ autofill: ['number', '4242424242424242'] }]);
// Paste and autofill reformat through payment's per-network grouping, a
// different code path from key-by-key typing.
add('number: paste an amex number', 'default', [{ paste: ['number', NETWORK_SAMPLES.amex] }]);
add('number: paste a dinersclub number', 'default', [{ paste: ['number', NETWORK_SAMPLES.dinersclub] }]);
add('number: autofill an amex number', 'default', [{ autofill: ['number', NETWORK_SAMPLES.amex] }]);

for (const [label, text] of [
  ['single digit 1', '1'],
  ['single digit 2 is padded', '2'],
  ['padded month, then the year', '230'],
  ['full date', '1230'],
  ['slash after one digit', '1/'],
  ['typed with slash', '12/30'],
  ['month 13', '13'],
  ['leading zero', '0'],
  ['past date', '0120'],
  ['too many digits', '123045'],
]) {
  add(`expiry: ${label}`, 'default', [{ focus: 'expiry' }, { type: ['expiry', text] }, { blur: 'expiry' }]);
}
add('expiry: backspace through the separator', 'default', [
  { type: ['expiry', '123'] },
  { press: ['expiry', 'Backspace'] },
  { press: ['expiry', 'Backspace'] },
  { press: ['expiry', 'Backspace'] },
]);
add('expiry: paste', 'default', [{ paste: ['expiry', '12/30'] }]);

add('cvc: three digits after a visa number', 'default', [{ type: ['number', NETWORK_SAMPLES.visa] }, { type: ['cvc', '123'] }]);
add('cvc: four digits after a visa number', 'default', [{ type: ['number', NETWORK_SAMPLES.visa] }, { type: ['cvc', '1234'] }]);
add('cvc: four digits after an amex number', 'default', [{ type: ['number', NETWORK_SAMPLES.amex] }, { type: ['cvc', '1234'] }]);
add('cvc: non-digits and overflow', 'default', [{ type: ['cvc', '1a2b3c45'] }]);

add('name: typing and clearing', 'default', [
  { type: ['name', 'Jane Doe'] },
  { press: ['name', 'ControlOrMeta+a'] },
  { press: ['name', 'Backspace'] },
]);

add('focus and flip through every field', 'default', [
  { focus: 'number' },
  { focus: 'name' },
  { focus: 'expiry' },
  { focus: 'cvc' },
  { blur: 'cvc' },
]);
add('amex: cvc focus', 'default', [{ type: ['number', NETWORK_SAMPLES.amex] }, { focus: 'cvc' }, { type: ['cvc', '1234'] }]);
add('complete visa card', 'default', [
  { type: ['number', NETWORK_SAMPLES.visa] },
  { type: ['name', 'Jane Doe'] },
  { type: ['expiry', '1230'] },
  { type: ['cvc', '123'] },
  { blur: 'cvc' },
]);

add('custom options: typed card', 'custom', [
  { type: ['number', NETWORK_SAMPLES.visa] },
  { type: ['name', 'Jane Doe'] },
  { type: ['expiry', '1230'] },
]);
add('masked: number display masks all but the last group', 'masked', [
  { type: ['number', '42424242'] },
  { type: ['number', '42424242'] },
]);
add('masked: amex', 'masked', [{ type: ['number', NETWORK_SAMPLES.amex] }]);
add('unformatted: input is left as typed', 'unformatted', [
  { type: ['number', '4242a4242424242424242'] },
  { type: ['expiry', '1230'] },
  { type: ['cvc', '12345'] },
]);
add('split: first and last name, month and year', 'split', [
  { type: ['first-name', 'Jane'] },
  { type: ['last-name', 'Doe'] },
  { type: ['expiry-month', '12'] },
  { type: ['expiry-year', '30'] },
  { focus: 'cvc' },
]);
add('prefilled: focus and edit', 'prefilled', [
  { focus: 'number' },
  { press: ['number', 'Backspace'] },
  { type: ['number', '1'] },
  { focus: 'cvc' },
]);

export const SCENARIOS = scenarios;
