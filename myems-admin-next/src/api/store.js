import http from './http';

/**
 * Store APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/store/*.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * import posts the bare parsed object and clone posts {"data": null}.
 *
 * Binding endpoints (all follow the same pattern):
 *   GET    /stores/{id}/{entityType}
 *   POST   /stores/{id}/{entityType}   body: {"data": {"<entity>_id": n}}
 *   DELETE /stores/{id}/{entityType}/{entityId}
 *
 * Meter binding has a 3-type variant (meters / virtualmeters / offlinemeters)
 * plus a check endpoint: GET /meters/{id}/stores?type=<metertype>.
 */

// ---- stores CRUD ----

/** GET /stores -> [{id, name, address, area, ...}] */
export function listStores() {
  return http.get('stores');
}

/** GET /stores?q=<keyword> */
export function searchStores(keyword) {
  return http.get('stores', { params: { q: keyword } });
}

/** POST /stores, 201 on success */
export function createStore(store) {
  return http.post('stores', { data: store });
}

/** PUT /stores/{id}, 200 on success */
export function updateStore(store) {
  return http.put('stores/' + store.id, { data: store });
}

/** DELETE /stores/{id}, 204 on success */
export function deleteStore(storeId) {
  return http.delete('stores/' + storeId);
}

/** GET /stores/{id}/export */
export function exportStore(storeId) {
  return http.get('stores/' + storeId + '/export');
}

/** POST /stores/import (bare JSON object, no envelope), 201 on success */
export function importStore(imported) {
  return http.post('stores/import', imported);
}

/** POST /stores/{id}/clone, body {"data": null}, 201 on success */
export function cloneStore(storeId) {
  return http.post('stores/' + storeId + '/clone', { data: null });
}

// ---- store meter binding (3 metertypes) ----

/** GET /stores/{id}/{metertype} -> bound meter rows */
export function listStoreMeters(storeId, metertype) {
  return http.get('stores/' + storeId + '/' + metertype);
}

/**
 * POST /stores/{id}/{metertype}, 201 on success.
 * Body picks the id field by metertype.
 */
export function bindStoreMeter(storeId, metertype, meterId) {
  let body;
  if (metertype === 'meters') {
    body = { meter_id: meterId };
  } else if (metertype === 'virtualmeters') {
    body = { virtual_meter_id: meterId };
  } else {
    body = { offline_meter_id: meterId };
  }
  return http.post('stores/' + storeId + '/' + metertype, { data: body });
}

/** DELETE /stores/{id}/{metertype}/{meterId}, 204 on success */
export function unbindStoreMeter(storeId, metertype, meterId) {
  return http.delete('stores/' + storeId + '/' + metertype + '/' + meterId);
}

/** GET /meters/{id}/stores?type=<metertype> -> stores bound to the meter */
export function checkMeterStoreBinding(meterId, metertype) {
  return http.get('meters/' + meterId + '/stores', { params: { type: metertype } });
}

// ---- store point binding ----

/** GET /stores/{id}/points */
export function listStorePoints(storeId) {
  return http.get('stores/' + storeId + '/points');
}

/** POST /stores/{id}/points, body {"data":{"point_id": n}}, 201 on success */
export function bindStorePoint(storeId, pointId) {
  return http.post('stores/' + storeId + '/points', { data: { point_id: pointId } });
}

/** DELETE /stores/{id}/points/{pointId}, 204 on success */
export function unbindStorePoint(storeId, pointId) {
  return http.delete('stores/' + storeId + '/points/' + pointId);
}

// ---- store sensor binding ----

/** GET /stores/{id}/sensors */
export function listStoreSensors(storeId) {
  return http.get('stores/' + storeId + '/sensors');
}

/** POST /stores/{id}/sensors, body {"data":{"sensor_id": n}}, 201 on success */
export function bindStoreSensor(storeId, sensorId) {
  return http.post('stores/' + storeId + '/sensors', { data: { sensor_id: sensorId } });
}

/** DELETE /stores/{id}/sensors/{sensorId}, 204 on success */
export function unbindStoreSensor(storeId, sensorId) {
  return http.delete('stores/' + storeId + '/sensors/' + sensorId);
}

// ---- store working calendar binding ----

/** GET /stores/{id}/workingcalendars */
export function listStoreWorkingCalendars(storeId) {
  return http.get('stores/' + storeId + '/workingcalendars');
}

/** POST /stores/{id}/workingcalendars, body {"data":{"working_calendar_id": n}}, 201 */
export function bindStoreWorkingCalendar(storeId, workingCalendarId) {
  return http.post('stores/' + storeId + '/workingcalendars', {
    data: { working_calendar_id: workingCalendarId }
  });
}

/** DELETE /stores/{id}/workingcalendars/{wcId}, 204 on success */
export function unbindStoreWorkingCalendar(storeId, workingCalendarId) {
  return http.delete('stores/' + storeId + '/workingcalendars/' + workingCalendarId);
}

// ---- store command binding ----

/** GET /stores/{id}/commands */
export function listStoreCommands(storeId) {
  return http.get('stores/' + storeId + '/commands');
}

/** POST /stores/{id}/commands, body {"data":{"command_id": n}}, 201 on success */
export function bindStoreCommand(storeId, commandId) {
  return http.post('stores/' + storeId + '/commands', { data: { command_id: commandId } });
}

/** DELETE /stores/{id}/commands/{cmdId}, 204 on success */
export function unbindStoreCommand(storeId, commandId) {
  return http.delete('stores/' + storeId + '/commands/' + commandId);
}
