import http from './http';

/**
 * FDD email message APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/fdd/emailmessage.service.js).
 * No new API is introduced; the page only wires getResult / delete, the
 * POST (multipart send) and GET item endpoints are not used by the UI.
 *
 * Field contract (myems-api/core/emailmessage.py):
 *   - GET /emailmessages?startdatetime=&enddatetime= takes local
 *     "YYYY-MM-DDTHH:mm:ss" strings (start must be earlier than end) and
 *     returns id, recipient_name, recipient_email, subject, message
 *     (<br> stripped), attachment_file_name, created_datetime /
 *     scheduled_datetime as epoch milliseconds plus status, ordered by
 *     created_datetime_utc ascending;
 *   - DELETE /emailmessages/{id} -> 204.
 */

// ---- fdd email message module ----

/** GET /emailmessages?startdatetime=&enddatetime= -> [{id, recipient_name, recipient_email, subject, message, attachment_file_name, created_datetime, scheduled_datetime, status}] */
export function listEmailMessages(startdatetime, enddatetime) {
  return http.get('emailmessages', {
    params: { startdatetime, enddatetime }
  });
}

/** DELETE /emailmessages/{id}, 204 on success */
export function deleteEmailMessage(emailMessageId) {
  return http.delete('emailmessages/' + emailMessageId);
}
