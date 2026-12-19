import http from './http';

/**
 * Operation log API, 1:1 against the existing myems-api endpoint
 * (see myems-admin/app/services/users/log/log.service.js). No new API is
 * introduced.
 *
 * GET /logs -> read-only audit-log rows from myems_user_db.tbl_logs:
 *   [{id, user_uuid, user_name, user_display_name, request_datetime,
 *     request_datetime_utc, request_method, resource_type, resource_id,
 *     request_body}]
 * request_datetime is the local-time string (the legacy list binds this even
 * though its header text says UTC); the API returns the latest 100 rows by
 * default (an optional ?limit caps at 1000).
 */

/** GET /logs -> [{id, user_name, user_uuid, request_datetime, ...}] */
export function listLogs() {
  return http.get('logs');
}
