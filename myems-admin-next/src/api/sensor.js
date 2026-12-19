import http from './http';

/**
 * Sensor APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/sensor/*.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * import posts the bare parsed object and clone posts {"data": null},
 * like the legacy services. The point binding endpoint takes a point_id
 * in a {"data"} envelope; the DELETE path segment is the point id.
 */

// ---- sensors ----

/** GET /sensors -> [{id, name, description}] */
export function listSensors() {
  return http.get('sensors');
}

/** GET /sensors?q=<keyword> */
export function searchSensors(keyword) {
  return http.get('sensors', { params: { q: keyword } });
}

/** POST /sensors, 201 on success */
export function createSensor(sensor) {
  return http.post('sensors', { data: sensor });
}

/** PUT /sensors/{id}, 200 on success (legacy sends the full row) */
export function updateSensor(sensor) {
  return http.put('sensors/' + sensor.id, { data: sensor });
}

/** DELETE /sensors/{id}, 204 on success */
export function deleteSensor(sensor) {
  return http.delete('sensors/' + sensor.id);
}

/** GET /sensors/{id}/export */
export function exportSensor(sensor) {
  return http.get('sensors/' + sensor.id + '/export');
}

/** POST /sensors/import (bare JSON object, no envelope), 201 on success */
export function importSensor(imported) {
  return http.post('sensors/import', imported);
}

/** POST /sensors/{id}/clone, body {"data": null}, 201 on success */
export function cloneSensor(sensor) {
  return http.post('sensors/' + sensor.id + '/clone', { data: null });
}

// ---- sensor points ----

/** GET /sensors/{id}/points -> [{id, name, data_source, address}] */
export function listSensorPoints(sensorId) {
  return http.get('sensors/' + sensorId + '/points');
}

/** POST /sensors/{id}/points, body {"data":{"point_id": n}}, 201 on success */
export function bindSensorPoint(sensorId, pointId) {
  return http.post('sensors/' + sensorId + '/points', { data: { point_id: pointId } });
}

/** DELETE /sensors/{id}/points/{point_id}, 204 on success */
export function unbindSensorPoint(sensorId, pointId) {
  return http.delete('sensors/' + sensorId + '/points/' + pointId);
}
