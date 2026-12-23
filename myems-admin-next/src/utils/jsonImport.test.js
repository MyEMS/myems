import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isImportPayload } from './jsonImport.js';

describe('isImportPayload', () => {
  it('rejects null, arrays, and primitives', () => {
    assert.equal(isImportPayload(null), false);
    assert.equal(isImportPayload([]), false);
    assert.equal(isImportPayload('x'), false);
    assert.equal(isImportPayload(1), false);
  });

  it('accepts a plain object payload', () => {
    assert.equal(isImportPayload({ name: 'meter' }), true);
  });
});
