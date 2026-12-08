// What the harness compares: everything a user or consumer code can see of
// the card and its inputs, serialised from the page.

export const FIELD_IDS = ['number', 'name', 'first-name', 'last-name', 'expiry', 'expiry-month', 'expiry-year', 'cvc'];

// Browser-sniffing classes card.js adds; irrelevant to behaviour.
const IGNORED_CLASSES = ['jp-card-safari', 'jp-card-ie-10', 'jp-card-ie-11'];

/** Records card-type-changed events from the first script on the page. */
export function recordEvents() {
  window.__parityEvents = [];
  document.addEventListener('card-type-changed', (event) => {
    window.__parityEvents.push({ type: 'card-type-changed', detail: event.detail });
  });
}

/** Runs in the page. Must be self-contained. */
export function observe({ fieldIds, ignoredClasses }) {
  const root = document.querySelector('#preview');
  const query = (selector) => (root ? root.querySelector(selector) : null);
  const classes = (el) =>
    el ? [...el.classList].filter((c) => c.startsWith('jp-card') && !ignoredClasses.includes(c)).sort() : null;
  const display = (el) => (el ? { text: el.textContent, classes: classes(el) } : null);

  const fields = {};
  for (const id of fieldIds) {
    const el = document.getElementById(id);
    if (el) {
      fields[id] = { value: el.value, classes: classes(el) };
    }
  }

  const container = query('.jp-card-container');
  const expiry = query('.jp-card-expiry');
  return {
    rendered: Boolean(query('.jp-card')),
    fields,
    card: classes(query('.jp-card')),
    displays: {
      number: display(query('.jp-card-number')),
      name: display(query('.jp-card-name')),
      expiry: expiry
        ? { ...display(expiry), before: expiry.getAttribute('data-before'), after: expiry.getAttribute('data-after') }
        : null,
      cvcFront: display(query('.jp-card-front .jp-card-cvc')),
      cvcBack: display(query('.jp-card-back .jp-card-cvc')),
    },
    containerTransform: container ? getComputedStyle(container).transform : null,
    focused: document.activeElement && document.activeElement.id ? document.activeElement.id : null,
    events: window.__parityEvents ? window.__parityEvents.slice() : [],
  };
}

export const observeArgs = { fieldIds: FIELD_IDS, ignoredClasses: IGNORED_CLASSES };

/** Lists every leaf path where two observations differ. */
export function differences(reference, candidate, path = '') {
  if (Object.is(reference, candidate)) {
    return [];
  }
  const bothObjects =
    reference && candidate && typeof reference === 'object' && typeof candidate === 'object' &&
    Array.isArray(reference) === Array.isArray(candidate);
  if (!bothObjects) {
    return [{ path: path || '(root)', reference, candidate }];
  }
  const keys = new Set([...Object.keys(reference), ...Object.keys(candidate)]);
  return [...keys].flatMap((key) => differences(reference[key], candidate[key], path ? `${path}.${key}` : key));
}
