import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isCompleteAdminSession } from '../utils/adminSession.js';

describe('isCompleteAdminSession', () => {
  it('rejects a partial local session that only sets is_admin', () => {
    assert.equal(isCompleteAdminSession({ is_admin: true }), false);
  });

  it('rejects a non-admin session even when uuid and token exist', () => {
    assert.equal(
      isCompleteAdminSession({ uuid: 'u', token: 't', is_admin: false }),
      false
    );
  });

  it('accepts a complete administrator session', () => {
    assert.equal(
      isCompleteAdminSession({ uuid: 'u', token: 't', is_admin: true }),
      true
    );
  });
});
