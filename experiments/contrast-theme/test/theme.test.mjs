import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, TARGETS } from '../src/generate.mjs';
import { isInSrgb, lc } from '../src/measure.mjs';

const theme = generate();

test('every generated colour is in sRGB gamut before it is rounded to hex', () => {
  for (const [role, { oklch }] of Object.entries(theme.solved)) {
    assert.ok(isInSrgb(oklch), `${role} ${JSON.stringify(oklch)} is outside sRGB`);
  }
});

test('every generated hex is within ±1 Lc of its target against the background', () => {
  for (const [role, target] of Object.entries(TARGETS)) {
    const measured = Math.abs(lc(theme.colors[role], theme.bg));
    assert.ok(Math.abs(measured - target) <= 1, `${role}: Lc ${measured.toFixed(2)}, target ${target}`);
  }
});
