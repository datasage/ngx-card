// Validation, ported from payment 2.4.7's `Payment.fns` (MIT, © Jesse
// Pollak). Same rules as 4.x, which validated through card.js.

import { NgxCardType, networkForNumber, networkForType } from './card-types';

export function luhnCheck(digits: string): boolean {
  let odd = true;
  let sum = 0;
  for (const char of [...digits].reverse()) {
    let digit = parseInt(char, 10);
    if ((odd = !odd)) {
      digit *= 2;
    }
    if (digit > 9) {
      digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

/** A known network, one of its lengths, and its Luhn check if it has one. */
export function isValidCardNumber(value: string): boolean {
  const num = value.replace(/\s+|-/g, '');
  if (!/^\d+$/.test(num)) {
    return false;
  }
  const network = networkForNumber(num);
  if (!network) {
    return false;
  }
  return network.length.includes(num.length) && (!network.luhn || luhnCheck(num));
}

/**
 * Month and year from "MM/YY", "MM/YYYY" or the same with spaces. A
 * two-digit year is in the current century. Missing parts are NaN.
 */
export function parseExpiry(value: string, now: Date = new Date()): { month: number; year: number } {
  const [month, year] = value.replace(/\s/g, '').split('/', 2);
  let fullYear = year;
  if (year?.length === 2 && /^\d+$/.test(year)) {
    fullYear = now.getFullYear().toString().slice(0, 2) + year;
  }
  return { month: parseInt(month, 10), year: parseInt(fullYear, 10) };
}

/** A month from 1 to 12 and a date that has not passed: valid through the month's end. */
export function isValidExpiry(month: number, year: number, now: Date = new Date()): boolean {
  if (!(month && year)) {
    return false;
  }
  const monthText = String(month).trim();
  let yearText = String(year).trim();
  if (!/^\d+$/.test(monthText) || !/^\d+$/.test(yearText)) {
    return false;
  }
  if (!(month <= 12)) {
    return false;
  }
  if (yearText.length === 2) {
    yearText = now.getFullYear().toString().slice(0, 2) + yearText;
  }
  // The first day of the following month; `month` is 1-based, so it is
  // that month's 0-based index. Years 0-99 map to 1900-1999, as in Date.
  const expiry = new Date(Number(yearText), month, 1);
  return expiry > now;
}

/** Digits of the card type's CVC length, or 3-4 digits when the type is unknown. */
export function isValidCvc(value: string, type: NgxCardType | null | undefined): boolean {
  const cvc = value.trim();
  if (!/^\d+$/.test(cvc)) {
    return false;
  }
  const network = networkForType(type);
  if (network) {
    return network.cvcLength.includes(cvc.length);
  }
  return cvc.length >= 3 && cvc.length <= 4;
}
