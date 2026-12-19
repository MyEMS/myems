import http from './http';

/**
 * FDD rule APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/fdd/rule.service.js). No new API is
 * introduced. CRUD keeps the {"data": {...}} envelope; import posts the
 * bare parsed object and clone posts {"data": null}.
 *
 * Field contract (myems-api/core/rule.py):
 *   - rows carry id, name, uuid, category, fdd_code, priority, channel,
 *     expression (JSON string), message_template, is_enabled,
 *     is_run_immediately and last / next_run_datetime rendered as local
 *     "YYYY-MM-DDTHH:mm:ss" strings (null when never run / unset);
 *   - POST/PUT require name, category (whitelist without GATEWAY /
 *     DATASOURCE), fdd_code, priority (CRITICAL/HIGH/MEDIUM/LOW),
 *     channel (WEB/EMAIL/SMS/WECHAT/CALL), a non-empty JSON-parseable
 *     expression string, non-empty message_template and bool
 *     is_enabled / is_run_immediately; there is no next_run_datetime
 *     input (the FDD worker schedules it);
 *   - run is a PUT /rules/{id}/run carrying {"data": row} and only flips
 *     is_run_immediately to 1.
 */

// ---- fdd rule module ----

/** GET /rules -> [{id, name, uuid, category, fdd_code, priority, channel, expression, message_template, is_enabled, last_run_datetime, next_run_datetime, is_run_immediately}] */
export function listRules() {
  return http.get('rules');
}

/** POST /rules, 201 on success */
export function createRule(rule) {
  return http.post('rules', { data: rule });
}

/** PUT /rules/{id}, 200 on success */
export function updateRule(rule) {
  return http.put('rules/' + rule.id, { data: rule });
}

/** PUT /rules/{id}/run, 200 on success (legacy runRule) */
export function runRule(rule) {
  return http.put('rules/' + rule.id + '/run', { data: rule });
}

/** DELETE /rules/{id}, 204 on success */
export function deleteRule(ruleId) {
  return http.delete('rules/' + ruleId);
}

/** GET /rules/{id}/export -> bare object for the export dialog */
export function exportRule(ruleId) {
  return http.get('rules/' + ruleId + '/export');
}

/** POST /rules/import (bare JSON object, no envelope), 201 on success */
export function importRule(imported) {
  return http.post('rules/import', imported);
}

/** POST /rules/{id}/clone, body {"data": null}, 201 on success */
export function cloneRule(ruleId) {
  return http.post('rules/' + ruleId + '/clone', { data: null });
}
