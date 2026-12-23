import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createLatestGate, reloadKeepingSearch } from './searchReload.js';

describe('reloadKeepingSearch', () => {
  it('reloads the full list when the search box is empty', () => {
    const calls = [];
    reloadKeepingSearch('  ', () => calls.push('all'), () => calls.push('search'));
    assert.deepEqual(calls, ['all']);
  });

  it('keeps the current keyword instead of resetting to the full list', () => {
    const calls = [];
    reloadKeepingSearch('AHb11', () => calls.push('all'), (keyword) => calls.push(keyword));
    assert.deepEqual(calls, ['AHb11']);
  });
});

describe('createLatestGate', () => {
  it('marks only the newest request as current', () => {
    const gate = createLatestGate();
    const first = gate.next();
    const second = gate.next();
    assert.equal(gate.isCurrent(first), false);
    assert.equal(gate.isCurrent(second), true);
  });
});
