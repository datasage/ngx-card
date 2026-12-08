// Differential test: every scenario runs on the reference build (4.x, card.js)
// and the candidate build side by side. After every step both pages are
// observed and must match; at the end the rendered cards are compared
// pixel by pixel. Intended differences live in allowlist.mjs.

import { test, expect } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { isAllowed } from './allowlist.mjs';
import { differences, observe, observeArgs, recordEvents } from './observe.mjs';
import { SCENARIOS } from './scenarios.mjs';

const REFERENCE_URL = process.env.PARITY_REFERENCE_URL ?? 'http://127.0.0.1:4401/';
const CANDIDATE_URL = process.env.PARITY_CANDIDATE_URL ?? 'http://127.0.0.1:4402/';
const CANDIDATE_MAJOR = Number(process.env.PARITY_CANDIDATE_MAJOR ?? 4);
// Share of pixels allowed to differ, with pixelmatch's per-pixel colour
// threshold. 4.x against itself renders pixel-identical in every scenario,
// so this is a small buffer; it is about a tenth of what squaring the
// card's 10px corners changes (~0.11%). Visual differences beyond it go in
// allowlist.mjs with a reason.
const MAX_DIFF_RATIO = Number(process.env.PARITY_MAX_DIFF_RATIO ?? 0.0001);
const PIXEL_THRESHOLD = 0.1;

async function openSide(browser, url, variant) {
  const context = await browser.newContext({ viewport: { width: 800, height: 700 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.addInitScript(recordEvents);
  await page.goto(`${url}?variant=${variant}`);
  await page.waitForSelector('#preview .jp-card', { timeout: 15_000 });
  await settle(page);
  return { context, page, errors };
}

// Let deferred formatting (setTimeout handlers) and rendering finish.
async function settle(page) {
  await page.evaluate(
    () => new Promise((resolve) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(resolve)), 30)),
  );
}

async function runStep(page, step) {
  const [kind, arg] = Object.entries(step)[0];
  switch (kind) {
    case 'type':
      await page.locator(`#${arg[0]}`).pressSequentially(arg[1]);
      break;
    case 'press':
      await page.locator(`#${arg[0]}`).press(arg[1]);
      break;
    case 'focus':
      await page.locator(`#${arg}`).focus();
      break;
    case 'blur':
      await page.locator(`#${arg}`).blur();
      break;
    case 'paste':
      await page.locator(`#${arg[0]}`).focus();
      await page.evaluate(([id, text]) => {
        const el = document.getElementById(id);
        el.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true }));
        document.execCommand('insertText', false, text);
      }, arg);
      break;
    case 'autofill':
      await page.evaluate(([id, text]) => {
        const el = document.getElementById(id);
        el.value = text;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, arg);
      break;
    default:
      throw new Error(`unknown step: ${kind}`);
  }
  await settle(page);
}

function describeStep(step) {
  const [kind, arg] = Object.entries(step)[0];
  return `${kind} ${JSON.stringify(arg)}`;
}

function comparePngs(referencePng, candidatePng) {
  const reference = PNG.sync.read(referencePng);
  const candidate = PNG.sync.read(candidatePng);
  if (reference.width !== candidate.width || reference.height !== candidate.height) {
    return { sizeMismatch: `${reference.width}x${reference.height} vs ${candidate.width}x${candidate.height}` };
  }
  const diff = new PNG({ width: reference.width, height: reference.height });
  const changed = pixelmatch(reference.data, candidate.data, diff.data, reference.width, reference.height, {
    threshold: PIXEL_THRESHOLD,
  });
  return { ratio: changed / (reference.width * reference.height), diffPng: PNG.sync.write(diff) };
}

for (const scenario of SCENARIOS) {
  test(scenario.name, async ({ browser }, testInfo) => {
    const reference = await openSide(browser, REFERENCE_URL, scenario.variant);
    const candidate = await openSide(browser, CANDIDATE_URL, scenario.variant);
    try {
      const mismatches = [];
      const check = async (label) => {
        const [ref, cand] = await Promise.all([
          reference.page.evaluate(observe, observeArgs),
          candidate.page.evaluate(observe, observeArgs),
        ]);
        for (const d of differences(ref, cand)) {
          if (!isAllowed(CANDIDATE_MAJOR, scenario.name, d.path)) {
            mismatches.push({ after: label, ...d });
          }
        }
      };

      await check('initial render');
      for (const step of scenario.steps) {
        await runStep(reference.page, step);
        await runStep(candidate.page, step);
        await check(describeStep(step));
      }

      const shoot = (side) =>
        side.page.locator('#preview .jp-card-container').screenshot({ animations: 'disabled', caret: 'hide' });
      const [refPng, candPng] = await Promise.all([shoot(reference), shoot(candidate)]);
      const pixels = comparePngs(refPng, candPng);
      const pixelsOk = !pixels.sizeMismatch && pixels.ratio <= MAX_DIFF_RATIO;
      if (!pixelsOk) {
        await testInfo.attach('reference.png', { body: refPng, contentType: 'image/png' });
        await testInfo.attach('candidate.png', { body: candPng, contentType: 'image/png' });
        if (pixels.diffPng) {
          await testInfo.attach('diff.png', { body: pixels.diffPng, contentType: 'image/png' });
        }
        if (!isAllowed(CANDIDATE_MAJOR, scenario.name, 'screenshot')) {
          mismatches.push({
            after: 'final step',
            path: 'screenshot',
            reference: 'reference.png',
            candidate: pixels.sizeMismatch ?? `${(pixels.ratio * 100).toFixed(2)}% of pixels differ`,
          });
        }
      }

      expect(mismatches, 'observations that differ between the reference and candidate builds').toEqual([]);
      expect(reference.errors, 'console errors on the reference page').toEqual([]);
      expect(candidate.errors, 'console errors on the candidate page').toEqual([]);
    } finally {
      await reference.context.close();
      await candidate.context.close();
    }
  });
}
