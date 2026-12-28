import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isBenignFirebasePopupAssertion,
  isOpaqueCrossOriginScriptError,
} from './runtimeErrorGuards';

test('isOpaqueCrossOriginScriptError matches strictly sanitized cross-origin Script error events', () => {
  assert.equal(
    isOpaqueCrossOriginScriptError({
      message: 'Script error.',
      filename: '',
      lineno: 0,
      colno: 0,
      error: null,
    }),
    true
  );

  assert.equal(
    isOpaqueCrossOriginScriptError({
      message: 'Script error',
      filename: '',
      lineno: 0,
      colno: 0,
      error: undefined,
    }),
    true
  );
});

test('isOpaqueCrossOriginScriptError never suppresses real same-origin application errors', () => {
  assert.equal(
    isOpaqueCrossOriginScriptError({
      message: 'TypeError: Cannot read properties of undefined',
      filename: 'https://example.com/src/App.tsx',
      lineno: 42,
      colno: 12,
      error: new TypeError('Cannot read properties of undefined'),
    }),
    false
  );

  assert.equal(
    isOpaqueCrossOriginScriptError({
      message: 'Script error.',
      filename: 'https://example.com/assets/index.js',
      lineno: 1,
      colno: 1,
      error: null,
    }),
    false
  );

  assert.equal(
    isOpaqueCrossOriginScriptError({
      message: 'Script error.',
      filename: '',
      lineno: 0,
      colno: 0,
      error: new Error('Real error'),
    }),
    false
  );
});

test('isBenignFirebasePopupAssertion matches only Firebase Auth popup teardown assertion', () => {
  assert.equal(
    isBenignFirebasePopupAssertion(
      new Error('INTERNAL ASSERTION FAILED: Pending promise was never set')
    ),
    true
  );
  assert.equal(
    isBenignFirebasePopupAssertion('Pending promise was never set'),
    true
  );
  assert.equal(
    isBenignFirebasePopupAssertion(new Error('Missing or insufficient permissions.')),
    false
  );
});
