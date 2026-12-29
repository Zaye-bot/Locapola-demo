import assert from 'node:assert/strict';
import test from 'node:test';
import { overlayExitClasses } from './overlayClasses';

test('overlay exit classes are applied only while the overlay is closing', () => {
  assert.equal(overlayExitClasses(true), '');
  assert.equal(overlayExitClasses(false), 'motion-exit pointer-events-none');
});
