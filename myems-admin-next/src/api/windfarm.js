import http from './http';

/**
 * Wind farm APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/windfarm/windfarm.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * import posts the bare parsed object and clone posts {"data": null}.
 *
 * Field contract (myems-api/core/windfarm.py):
 *   - rows carry nested contact / cost_center / svg objects plus qrcode;
 *   - POST/PUT require name, address, latitude (-90..90), longitude
 *     (-180..180), rated_power (> 0), contact_id, cost_center_id and
 *     svg_id; description is optional.
 */

// ---- wind farm settings module ----

/** GET /windfarms -> [{id, name, uuid, address, latitude, longitude, rated_power, contact, cost_center, svg, description, qrcode}] */
export function listWindFarms() {
  return http.get('windfarms');
}

/** GET /windfarms?q=<keyword> (legacy keyup search) */
export function searchWindFarms(keyword) {
  return http.get('windfarms', { params: { q: keyword } });
}

/** POST /windfarms, 201 on success */
export function createWindFarm(windFarm) {
  return http.post('windfarms', { data: windFarm });
}

/** PUT /windfarms/{id}, 200 on success */
export function updateWindFarm(windFarm) {
  return http.put('windfarms/' + windFarm.id, { data: windFarm });
}

/** DELETE /windfarms/{id}, 204 on success */
export function deleteWindFarm(windFarmId) {
  return http.delete('windfarms/' + windFarmId);
}

/** GET /windfarms/{id}/export -> bare object for the export dialog */
export function exportWindFarm(windFarmId) {
  return http.get('windfarms/' + windFarmId + '/export');
}

/** POST /windfarms/import (bare JSON object, no envelope), 201 on success */
export function importWindFarm(imported) {
  return http.post('windfarms/import', imported);
}

/** POST /windfarms/{id}/clone, body {"data": null}, 201 on success */
export function cloneWindFarm(windFarmId) {
  return http.post('windfarms/' + windFarmId + '/clone', { data: null });
}
