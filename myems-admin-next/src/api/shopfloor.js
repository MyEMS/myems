import http from './http';

/**
 * Shopfloor APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin controllers for views/settings/shopfloor/shopfloor.html).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * import posts the bare parsed object and clone posts {"data": null}.
 *
 * Binding endpoints (all follow the same pattern):
 *   GET    /shopfloors/{id}/{entityType}
 *   POST   /shopfloors/{id}/{entityType}   body: {"data": {"<entity>_id": n}}
 *   DELETE /shopfloors/{id}/{entityType}/{entityId}
 *
 * Meter binding has a 3-type variant (meters / virtualmeters / offlinemeters)
 * plus a check endpoint: GET /meters/{id}/shopfloors?type=<metertype>.
 * Equipment binding is unique to shopfloor (no meter-type variant and no
 * reverse-check endpoint; a plain bind/unbind pair).
 */

// ---- shopfloors CRUD ----

/** GET /shopfloors -> [{id, name, area, is_input_counted, ...}] */
export function listShopfloors() {
  return http.get('shopfloors');
}

/** GET /shopfloors?q=<keyword> */
export function searchShopfloors(keyword) {
  return http.get('shopfloors', { params: { q: keyword } });
}

/** POST /shopfloors, 201 on success */
export function createShopfloor(shopfloor) {
  return http.post('shopfloors', { data: shopfloor });
}

/** PUT /shopfloors/{id}, 200 on success */
export function updateShopfloor(shopfloor) {
  return http.put('shopfloors/' + shopfloor.id, { data: shopfloor });
}

/** DELETE /shopfloors/{id}, 204 on success */
export function deleteShopfloor(shopfloorId) {
  return http.delete('shopfloors/' + shopfloorId);
}

/** GET /shopfloors/{id}/export */
export function exportShopfloor(shopfloorId) {
  return http.get('shopfloors/' + shopfloorId + '/export');
}

/** POST /shopfloors/import (bare JSON object, no envelope), 201 on success */
export function importShopfloor(imported) {
  return http.post('shopfloors/import', imported);
}

/** POST /shopfloors/{id}/clone, body {"data": null}, 201 on success */
export function cloneShopfloor(shopfloorId) {
  return http.post('shopfloors/' + shopfloorId + '/clone', { data: null });
}

// ---- shopfloor meter binding (3 metertypes) ----

/** GET /shopfloors/{id}/{metertype} -> bound meter rows */
export function listShopfloorMeters(shopfloorId, metertype) {
  return http.get('shopfloors/' + shopfloorId + '/' + metertype);
}

/**
 * POST /shopfloors/{id}/{metertype}, 201 on success.
 * Body picks the id field by metertype.
 */
export function bindShopfloorMeter(shopfloorId, metertype, meterId) {
  let body;
  if (metertype === 'meters') {
    body = { meter_id: meterId };
  } else if (metertype === 'virtualmeters') {
    body = { virtual_meter_id: meterId };
  } else {
    body = { offline_meter_id: meterId };
  }
  return http.post('shopfloors/' + shopfloorId + '/' + metertype, { data: body });
}

/** DELETE /shopfloors/{id}/{metertype}/{meterId}, 204 on success */
export function unbindShopfloorMeter(shopfloorId, metertype, meterId) {
  return http.delete('shopfloors/' + shopfloorId + '/' + metertype + '/' + meterId);
}

/** GET /meters/{id}/shopfloors?type=<metertype> -> shopfloors bound to the meter */
export function checkMeterShopfloorBinding(meterId, metertype) {
  return http.get('meters/' + meterId + '/shopfloors', { params: { type: metertype } });
}

// ---- shopfloor equipment binding (shopfloor-specific) ----

/** GET /shopfloors/{id}/equipments -> bound equipment rows */
export function listShopfloorEquipments(shopfloorId) {
  return http.get('shopfloors/' + shopfloorId + '/equipments');
}

/** POST /shopfloors/{id}/equipments, body {"data":{"equipment_id": n}}, 201 on success */
export function bindShopfloorEquipment(shopfloorId, equipmentId) {
  return http.post('shopfloors/' + shopfloorId + '/equipments', {
    data: { equipment_id: equipmentId }
  });
}

/** DELETE /shopfloors/{id}/equipments/{equipmentId}, 204 on success */
export function unbindShopfloorEquipment(shopfloorId, equipmentId) {
  return http.delete('shopfloors/' + shopfloorId + '/equipments/' + equipmentId);
}

// ---- shopfloor point binding ----

/** GET /shopfloors/{id}/points */
export function listShopfloorPoints(shopfloorId) {
  return http.get('shopfloors/' + shopfloorId + '/points');
}

/** POST /shopfloors/{id}/points, body {"data":{"point_id": n}}, 201 on success */
export function bindShopfloorPoint(shopfloorId, pointId) {
  return http.post('shopfloors/' + shopfloorId + '/points', { data: { point_id: pointId } });
}

/** DELETE /shopfloors/{id}/points/{pointId}, 204 on success */
export function unbindShopfloorPoint(shopfloorId, pointId) {
  return http.delete('shopfloors/' + shopfloorId + '/points/' + pointId);
}

// ---- shopfloor sensor binding ----

/** GET /shopfloors/{id}/sensors */
export function listShopfloorSensors(shopfloorId) {
  return http.get('shopfloors/' + shopfloorId + '/sensors');
}

/** POST /shopfloors/{id}/sensors, body {"data":{"sensor_id": n}}, 201 on success */
export function bindShopfloorSensor(shopfloorId, sensorId) {
  return http.post('shopfloors/' + shopfloorId + '/sensors', { data: { sensor_id: sensorId } });
}

/** DELETE /shopfloors/{id}/sensors/{sensorId}, 204 on success */
export function unbindShopfloorSensor(shopfloorId, sensorId) {
  return http.delete('shopfloors/' + shopfloorId + '/sensors/' + sensorId);
}

// ---- shopfloor working calendar binding ----

/** GET /shopfloors/{id}/workingcalendars */
export function listShopfloorWorkingCalendars(shopfloorId) {
  return http.get('shopfloors/' + shopfloorId + '/workingcalendars');
}

/** POST /shopfloors/{id}/workingcalendars, body {"data":{"working_calendar_id": n}}, 201 */
export function bindShopfloorWorkingCalendar(shopfloorId, workingCalendarId) {
  return http.post('shopfloors/' + shopfloorId + '/workingcalendars', {
    data: { working_calendar_id: workingCalendarId }
  });
}

/** DELETE /shopfloors/{id}/workingcalendars/{wcId}, 204 on success */
export function unbindShopfloorWorkingCalendar(shopfloorId, workingCalendarId) {
  return http.delete('shopfloors/' + shopfloorId + '/workingcalendars/' + workingCalendarId);
}

// ---- shopfloor command binding ----

/** GET /shopfloors/{id}/commands */
export function listShopfloorCommands(shopfloorId) {
  return http.get('shopfloors/' + shopfloorId + '/commands');
}

/** POST /shopfloors/{id}/commands, body {"data":{"command_id": n}}, 201 on success */
export function bindShopfloorCommand(shopfloorId, commandId) {
  return http.post('shopfloors/' + shopfloorId + '/commands', { data: { command_id: commandId } });
}

/** DELETE /shopfloors/{id}/commands/{cmdId}, 204 on success */
export function unbindShopfloorCommand(shopfloorId, commandId) {
  return http.delete('shopfloors/' + shopfloorId + '/commands/' + commandId);
}
