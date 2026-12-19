import http from './http';

/**
 * FDD text message (SMS outbox) APIs, 1:1 against the existing myems-api
 * endpoints (see myems-admin/app/services/fdd/textmessage.service.js).
 * No new API is introduced; the legacy service also exposes search / add
 * helpers that the page never wires up, so they are not ported.
 *
 * Field contract (myems-api/core/textmessage.py):
 *   - GET /textmessages?startdatetime=&enddatetime= takes local
 *     "YYYY-MM-DDTHH:mm:ss" strings (start must be earlier than end) and
 *     returns id, recipient_name, recipient_mobile, message,
 *     created_datetime / scheduled_datetime as epoch milliseconds plus
 *     acknowledge_code and status;
 *   - DELETE /textmessages/{id} -> 204.
 */

// ---- fdd text message module ----

/** GET /textmessages?startdatetime=&enddatetime= -> [{id, recipient_name, recipient_mobile, message, created_datetime, scheduled_datetime, acknowledge_code, status}] */
export function listTextMessages(startdatetime, enddatetime) {
  return http.get('textmessages', {
    params: { startdatetime, enddatetime }
  });
}

/** DELETE /textmessages/{id}, 204 on success */
export function deleteTextMessage(textMessageId) {
  return http.delete('textmessages/' + textMessageId);
}
