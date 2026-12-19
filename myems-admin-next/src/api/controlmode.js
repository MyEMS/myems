import http from './http';

/**
 * Control Mode APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/controlmode/controlmode.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope; the
 * control mode carries {name, is_active, times:[{start_time_of_day,
 * end_time_of_day, power_value}]}. Clone posts {"data": null}; import posts
 * the bare parsed JSON object (no envelope), exactly like the legacy service.
 */

/** GET /controlmodes -> [{id, name, uuid, is_active, times:[...]}] */
export function listControlModes() {
  return http.get('controlmodes');
}

/** POST /controlmodes, 201 on success */
export function createControlMode(controlmode) {
  return http.post('controlmodes', { data: controlmode });
}

/** PUT /controlmodes/{id}, 200 on success (legacy sends the full row) */
export function updateControlMode(controlmode) {
  return http.put('controlmodes/' + controlmode.id, { data: controlmode });
}

/** DELETE /controlmodes/{id}, 204 on success */
export function deleteControlMode(controlmode) {
  return http.delete('controlmodes/' + controlmode.id);
}

/** GET /controlmodes/{id}/export -> {name, is_active, times:[...]} */
export function exportControlMode(controlmode) {
  return http.get('controlmodes/' + controlmode.id + '/export');
}

/** POST /controlmodes/import, bare JSON body (no {"data"} envelope), 201 on success */
export function importControlMode(controlmodeObject) {
  return http.post('controlmodes/import', controlmodeObject);
}

/** POST /controlmodes/{id}/clone, body {"data": null}, 201 on success */
export function cloneControlMode(controlmode) {
  return http.post('controlmodes/' + controlmode.id + '/clone', { data: null });
}
