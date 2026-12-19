import http from './http';

/**
 * FDD wechat message APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/fdd/wechatmessage.service.js).
 * No new API is introduced; the page only wires getResult / delete, the
 * POST / PUT item endpoints are not used by the UI.
 *
 * Field contract (myems-api/core/wechatmessage.py):
 *   - GET /wechatmessages?startdatetime=&enddatetime= takes local
 *     "YYYY-MM-DDTHH:mm:ss" strings (start must be earlier than end) and
 *     returns id, recipient_name, recipient_openid, message_template_id,
 *     message_data, created_datetime_utc / scheduled_datetime_utc as epoch
 *     milliseconds, acknowledge_code and status, ordered by
 *     created_datetime_utc descending;
 *   - DELETE /wechatmessages/{id} -> 204.
 */

// ---- fdd wechat message module ----

/** GET /wechatmessages?startdatetime=&enddatetime= -> [{id, recipient_name, recipient_openid, message_template_id, message_data, created_datetime_utc, scheduled_datetime_utc, acknowledge_code, status}] */
export function listWechatMessages(startdatetime, enddatetime) {
  return http.get('wechatmessages', {
    params: { startdatetime, enddatetime }
  });
}

/** DELETE /wechatmessages/{id}, 204 on success */
export function deleteWechatMessage(wechatMessageId) {
  return http.delete('wechatmessages/' + wechatMessageId);
}
