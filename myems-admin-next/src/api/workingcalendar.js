import http from './http';

/**
 * Working Calendar / Non Working Day APIs, 1:1 against the existing myems-api
 * endpoints (see myems-admin/app/services/settings/workingcalendar/
 * workingcalendar.service.js and workingcalendarnonworkingday.service.js).
 * No new API is introduced.
 *
 * GET /workingcalendars -> [{id, name, description}].
 * POST/PUT wrap the object in a {"data"} envelope, like most settings APIs.
 * The non working day collection is read under
 * /workingcalendars/{id}/nonworkingdays, while the item endpoints (PUT/DELETE)
 * live under /nonworkingdays/{id} (the legacy service built exactly that).
 * Import posts the bare parsed object (no envelope) and clone posts
 * {"data": null}, both like the legacy service.
 */

// ---- working calendars ----

/** GET /workingcalendars -> [{id, name, description}] */
export function listWorkingCalendars() {
  return http.get('workingcalendars');
}

/** POST /workingcalendars {data:{name, description}}, 201 on success */
export function createWorkingCalendar(workingCalendar) {
  return http.post('workingcalendars', { data: workingCalendar });
}

/** PUT /workingcalendars/{id} {data:{...}}, 200 on success */
export function updateWorkingCalendar(workingCalendar) {
  return http.put('workingcalendars/' + workingCalendar.id, { data: workingCalendar });
}

/** DELETE /workingcalendars/{id}, 204 on success */
export function deleteWorkingCalendar(id) {
  return http.delete('workingcalendars/' + id);
}

/** GET /workingcalendars/{id}/export */
export function exportWorkingCalendar(id) {
  return http.get('workingcalendars/' + id + '/export');
}

/** POST /workingcalendars/import (bare JSON object, no envelope), 201 on success */
export function importWorkingCalendar(imported) {
  return http.post('workingcalendars/import', imported);
}

/** POST /workingcalendars/{id}/clone, body {"data": null}, 201 on success */
export function cloneWorkingCalendar(id) {
  return http.post('workingcalendars/' + id + '/clone', { data: null });
}

// ---- non working days ----

/** GET /workingcalendars/{id}/nonworkingdays -> [{id, working_calendar_id, date_local, description}] */
export function listNonWorkingDays(workingCalendarId) {
  return http.get('workingcalendars/' + workingCalendarId + '/nonworkingdays');
}

/** POST /workingcalendars/{id}/nonworkingdays {data:{working_calendar_id, date_local, description}}, 201 */
export function createNonWorkingDay(workingCalendarId, nonWorkingDay) {
  return http.post('workingcalendars/' + workingCalendarId + '/nonworkingdays', { data: nonWorkingDay });
}

/** PUT /nonworkingdays/{id} {data:{...}}, 200 on success */
export function updateNonWorkingDay(nonWorkingDay) {
  return http.put('nonworkingdays/' + nonWorkingDay.id, { data: nonWorkingDay });
}

/** DELETE /nonworkingdays/{id}, 204 on success */
export function deleteNonWorkingDay(id) {
  return http.delete('nonworkingdays/' + id);
}
