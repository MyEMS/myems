import http from './http';

/**
 * Web message (FDD alarm displayed in the top navbar badge) APIs.
 * Reuses the existing myems-api endpoints, see
 * myems-admin/app/services/fdd/webmessage.service.js.
 */

/**
 * List unread web messages of the current user. Endpoint: GET /webmessagesnew
 */
export function getStatusNewResult() {
  return http.get('webmessagesnew');
}

/**
 * Mark web messages as read. Endpoint: PUT /webmessagesnew
 */
export function resetStatusNewResult(data) {
  return http.put('webmessagesnew', { data });
}

/**
 * M39 FDD web message alarms page (/fdd/webmessage), 1:1 against the same
 * existing endpoints (myems-admin/app/services/fdd/webmessage.service.js).
 *
 * Field contract (myems-api/core/webmessage.py):
 *   - GET /webmessages?status=&priority=&startdatetime=&enddatetime= takes
 *     local "YYYY-MM-DDTHH:mm:ss" strings (start earlier than end), status in
 *     new/read/acknowledged/all and priority in LOW/MEDIUM/HIGH/CRITICAL/ALL;
 *     returns the current user's rows id, subject, message (<br> stripped),
 *     created/start/end/update datetime as epoch milliseconds, status and
 *     reply (may be null), ordered by created_datetime_utc descending;
 *   - PUT /webmessages/{id} body {"data": row} with status
 *     new/acknowledged/read (reply required for acknowledged) -> 200;
 *   - DELETE /webmessages/{id} -> 204;
 *   - PUT /webmessagesnew body {"data": {"status": "read"}} -> 200
 *     (the topbar resetStatusNewResult above stays untouched; the page uses
 *     its own named wrapper below).
 */

// ---- fdd web message alarms module (M39) ----

/** GET /webmessages?status=&priority=&startdatetime=&enddatetime= -> [{id, subject, message, created_datetime, status, reply, ...}] */
export function listWebMessages(query) {
  return http.get('webmessages', {
    params: {
      status: query.status,
      priority: query.priority,
      startdatetime: query.startdatetime,
      enddatetime: query.enddatetime
    }
  });
}

/** PUT /webmessages/{id}, {"data": webmessage}, 200 on success */
export function editWebMessage(webmessage) {
  return http.put('webmessages/' + webmessage.id, { data: webmessage });
}

/** DELETE /webmessages/{id}, 204 on success */
export function deleteWebMessage(webMessageId) {
  return http.delete('webmessages/' + webMessageId);
}

/** PUT /webmessagesnew, {"data": {"status": "read"}}, 200 on success */
export function markAllWebMessageAsRead() {
  return http.put('webmessagesnew', { data: { status: 'read' } });
}
