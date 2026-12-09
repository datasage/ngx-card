// How input values become preview text, ported from card.js 2.5.4's
// bindVal/setVal and its filters (MIT, © Jesse Pollak).

/**
 * Joins the values of one field's inputs (two for a split name or expiry).
 * A result that is only the separator counts as empty, as in card.js.
 */
export function joinValues(values: readonly string[], separator: string): string {
  const joined = values.join(separator);
  return joined === separator ? '' : joined;
}

/** card.js's expiry separator: a slash once the month has two characters or a year exists. */
export function expirySeparator(values: readonly string[]): string {
  return (values[0] ?? '').length === 2 || values[1] ? '/' : '';
}

/** The expiry as the preview and validation see it: no spaces, and a lone "0" is empty. */
export function expiryText(values: readonly string[]): string {
  const value = joinValues(values, expirySeparator(values));
  return value === '0' ? '' : value.replace(/\s+/g, '');
}

/** Masks every digit but the last group's, or every digit while there are fewer than three groups. */
export function maskCardNumber(value: string, mask: string): string {
  const groups = value.split(' ');
  if (groups.length < 3) {
    return value.replace(/\d/g, mask);
  }
  return groups.map((group, i) => (i === groups.length - 1 ? group : group.replace(/\d/g, mask))).join(' ');
}
