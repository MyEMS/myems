import http from './http';

/**
 * Meter family APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/meter/*.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * import posts the bare parsed object and clone posts {"data": null},
 * like the legacy services. Binding endpoints take a point_id / command_id
 * in a {"data"} envelope; the DELETE path segment is the point/command id.
 */

// ---- meters ----

/** GET /meters -> [{id, name, energy_category, energy_item, cost_center, master_meter, ...}] */
export function listMeters() {
  return http.get('meters');
}

/** GET /meters?q=<keyword> */
export function searchMeters(keyword) {
  return http.get('meters', { params: { q: keyword } });
}

/** POST /meters, 201 on success */
export function createMeter(meter) {
  return http.post('meters', { data: meter });
}

/** PUT /meters/{id}, 200 on success (legacy sends the full row) */
export function updateMeter(meter) {
  return http.put('meters/' + meter.id, { data: meter });
}

/** DELETE /meters/{id}, 204 on success */
export function deleteMeter(meter) {
  return http.delete('meters/' + meter.id);
}

/** GET /meters/{id}/submeters -> child meters */
export function listMeterSubmeters(meterId) {
  return http.get('meters/' + meterId + '/submeters');
}

/** GET /meters/{id}/export */
export function exportMeter(meter) {
  return http.get('meters/' + meter.id + '/export');
}

/** POST /meters/import (bare JSON object, no envelope), 201 on success */
export function importMeter(imported) {
  return http.post('meters/import', imported);
}

/** POST /meters/{id}/clone, body {"data": null}, 201 on success */
export function cloneMeter(meter) {
  return http.post('meters/' + meter.id + '/clone', { data: null });
}

// ---- meter points ----

/** GET /meters/{id}/points -> [{id, name, data_source, address}] */
export function listMeterPoints(meterId) {
  return http.get('meters/' + meterId + '/points');
}

/** POST /meters/{id}/points, body {"data":{"point_id": n}}, 201 on success */
export function bindMeterPoint(meterId, pointId) {
  return http.post('meters/' + meterId + '/points', { data: { point_id: pointId } });
}

/** DELETE /meters/{id}/points/{point_id}, 204 on success */
export function unbindMeterPoint(meterId, pointId) {
  return http.delete('meters/' + meterId + '/points/' + pointId);
}

// ---- meter commands ----

/** GET /meters/{id}/commands -> [{id, name, uuid}] */
export function listMeterCommands(meterId) {
  return http.get('meters/' + meterId + '/commands');
}

/** POST /meters/{id}/commands, body {"data":{"command_id": n}}, 201 on success */
export function bindMeterCommand(meterId, commandId) {
  return http.post('meters/' + meterId + '/commands', { data: { command_id: commandId } });
}

/** DELETE /meters/{id}/commands/{command_id}, 204 on success */
export function unbindMeterCommand(meterId, commandId) {
  return http.delete('meters/' + meterId + '/commands/' + commandId);
}

// ---- virtual meters ----

/** GET /virtualmeters -> [{id, name, expression, energy_category, ...}] */
export function listVirtualMeters() {
  return http.get('virtualmeters');
}

/** GET /virtualmeters?q=<keyword> */
export function searchVirtualMeters(keyword) {
  return http.get('virtualmeters', { params: { q: keyword } });
}

/** POST /virtualmeters, 201 on success */
export function createVirtualMeter(virtualMeter) {
  return http.post('virtualmeters', { data: virtualMeter });
}

/** PUT /virtualmeters/{id}, 200 on success */
export function updateVirtualMeter(virtualMeter) {
  return http.put('virtualmeters/' + virtualMeter.id, { data: virtualMeter });
}

/** DELETE /virtualmeters/{id}, 204 on success */
export function deleteVirtualMeter(virtualMeter) {
  return http.delete('virtualmeters/' + virtualMeter.id);
}

/** GET /virtualmeters/{id}/export */
export function exportVirtualMeter(virtualMeter) {
  return http.get('virtualmeters/' + virtualMeter.id + '/export');
}

/** POST /virtualmeters/import (bare JSON object, no envelope), 201 on success */
export function importVirtualMeter(imported) {
  return http.post('virtualmeters/import', imported);
}

/** POST /virtualmeters/{id}/clone, body {"data": null}, 201 on success */
export function cloneVirtualMeter(virtualMeter) {
  return http.post('virtualmeters/' + virtualMeter.id + '/clone', { data: null });
}

// ---- offline meters ----

/** GET /offlinemeters -> [{id, name, hourly_low_limit, hourly_high_limit, ...}] */
export function listOfflineMeters() {
  return http.get('offlinemeters');
}

/** GET /offlinemeters?q=<keyword> */
export function searchOfflineMeters(keyword) {
  return http.get('offlinemeters', { params: { q: keyword } });
}

/** POST /offlinemeters, 201 on success */
export function createOfflineMeter(offlineMeter) {
  return http.post('offlinemeters', { data: offlineMeter });
}

/** PUT /offlinemeters/{id}, 200 on success */
export function updateOfflineMeter(offlineMeter) {
  return http.put('offlinemeters/' + offlineMeter.id, { data: offlineMeter });
}

/** DELETE /offlinemeters/{id}, 204 on success */
export function deleteOfflineMeter(offlineMeter) {
  return http.delete('offlinemeters/' + offlineMeter.id);
}

/** GET /offlinemeters/{id}/export */
export function exportOfflineMeter(offlineMeter) {
  return http.get('offlinemeters/' + offlineMeter.id + '/export');
}

/** POST /offlinemeters/import (bare JSON object, no envelope), 201 on success */
export function importOfflineMeter(imported) {
  return http.post('offlinemeters/import', imported);
}

/** POST /offlinemeters/{id}/clone, body {"data": null}, 201 on success */
export function cloneOfflineMeter(offlineMeter) {
  return http.post('offlinemeters/' + offlineMeter.id + '/clone', { data: null });
}

// ---- offline meter files ----

/** GET /offlinemeterfiles -> [{id, file_name, uuid, upload_datetime, status}] */
export function listOfflineMeterFiles() {
  return http.get('offlinemeterfiles');
}

/** POST /offlinemeterfiles (multipart/form-data, field "file"), 201 on success */
export function uploadOfflineMeterFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  return http.post('offlinemeterfiles', formData);
}

/** GET /offlinemeterfiles/{id}/restore, 200 on success */
export function restoreOfflineMeterFile(offlineMeterFile) {
  return http.get('offlinemeterfiles/' + offlineMeterFile.id + '/restore');
}

/** DELETE /offlinemeterfiles/{id}, 204 on success */
export function deleteOfflineMeterFile(offlineMeterFile) {
  return http.delete('offlinemeterfiles/' + offlineMeterFile.id);
}
