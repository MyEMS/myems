import http from './http';

/**
 * Advanced report APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/advancedreport/advancedreport.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * import posts the bare parsed object and clone posts {"data": null}.
 *
 * Field contract (myems-api/core/advancedreport.py):
 *   - rows carry id, name, uuid, expression (JSON string), is_enabled,
 *     is_run_immediately and last / next_run_datetime rendered as local
 *     "YYYY-MM-DDTHH:mm:ss" strings (null when never run / unset);
 *   - POST/PUT require name, a non-empty JSON-parseable expression string,
 *     bool is_enabled / is_run_immediately; PUT also requires a parseable
 *     next_run_datetime ("%Y-%m-%dT%H:%M:%S");
 *   - run is a PUT /advancedreports/{id}/run carrying {"data": row}.
 */

// ---- advanced report settings module ----

/** GET /advancedreports -> [{id, name, uuid, expression, is_enabled, last_run_datetime, next_run_datetime, is_run_immediately}] */
export function listAdvancedReports() {
  return http.get('advancedreports');
}

/** POST /advancedreports, 201 on success */
export function createAdvancedReport(advancedReport) {
  return http.post('advancedreports', { data: advancedReport });
}

/** PUT /advancedreports/{id}, 200 on success */
export function updateAdvancedReport(advancedReport) {
  return http.put('advancedreports/' + advancedReport.id, { data: advancedReport });
}

/** PUT /advancedreports/{id}/run, 200 on success (legacy runAdvancedReport) */
export function runAdvancedReport(advancedReport) {
  return http.put('advancedreports/' + advancedReport.id + '/run', { data: advancedReport });
}

/** DELETE /advancedreports/{id}, 204 on success */
export function deleteAdvancedReport(advancedReportId) {
  return http.delete('advancedreports/' + advancedReportId);
}

/** GET /advancedreports/{id}/export -> bare object for the export dialog */
export function exportAdvancedReport(advancedReportId) {
  return http.get('advancedreports/' + advancedReportId + '/export');
}

/** POST /advancedreports/import (bare JSON object, no envelope), 201 on success */
export function importAdvancedReport(imported) {
  return http.post('advancedreports/import', imported);
}

/** POST /advancedreports/{id}/clone, body {"data": null}, 201 on success */
export function cloneAdvancedReport(advancedReportId) {
  return http.post('advancedreports/' + advancedReportId + '/clone', { data: null });
}
