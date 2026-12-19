import http from './http';

/**
 * Tenant APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/tenant/*.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * import posts the bare parsed object and clone posts {"data": null}.
 *
 * Binding endpoints (all follow the same pattern):
 *   GET    /tenants/{id}/{entityType}
 *   POST   /tenants/{id}/{entityType}   body: {"data": {"<entity>_id": n}}
 *   DELETE /tenants/{id}/{entityType}/{entityId}
 *
 * Meter binding has a 3-type variant (meters / virtualmeters / offlinemeters)
 * plus a check endpoint: GET /meters/{id}/tenants?type=<metertype>.
 */

// ---- tenants CRUD ----

/** GET /tenants -> [{id, name, buildings, floors, rooms, area, ...}] */
export function listTenants() {
  return http.get('tenants');
}

/** GET /tenants?q=<keyword> */
export function searchTenants(keyword) {
  return http.get('tenants', { params: { q: keyword } });
}

/** POST /tenants, 201 on success */
export function createTenant(tenant) {
  return http.post('tenants', { data: tenant });
}

/** PUT /tenants/{id}, 200 on success */
export function updateTenant(tenant) {
  return http.put('tenants/' + tenant.id, { data: tenant });
}

/** DELETE /tenants/{id}, 204 on success */
export function deleteTenant(tenantId) {
  return http.delete('tenants/' + tenantId);
}

/** GET /tenants/{id}/export */
export function exportTenant(tenantId) {
  return http.get('tenants/' + tenantId + '/export');
}

/** POST /tenants/import (bare JSON object, no envelope), 201 on success */
export function importTenant(imported) {
  return http.post('tenants/import', imported);
}

/** POST /tenants/{id}/clone, body {"data": null}, 201 on success */
export function cloneTenant(tenantId) {
  return http.post('tenants/' + tenantId + '/clone', { data: null });
}

// ---- tenant meter binding (3 metertypes) ----

/** GET /tenants/{id}/{metertype} -> bound meter rows */
export function listTenantMeters(tenantId, metertype) {
  return http.get('tenants/' + tenantId + '/' + metertype);
}

/**
 * POST /tenants/{id}/{metertype}, 201 on success.
 * Body picks the id field by metertype.
 */
export function bindTenantMeter(tenantId, metertype, meterId) {
  let body;
  if (metertype === 'meters') {
    body = { meter_id: meterId };
  } else if (metertype === 'virtualmeters') {
    body = { virtual_meter_id: meterId };
  } else {
    body = { offline_meter_id: meterId };
  }
  return http.post('tenants/' + tenantId + '/' + metertype, { data: body });
}

/** DELETE /tenants/{id}/{metertype}/{meterId}, 204 on success */
export function unbindTenantMeter(tenantId, metertype, meterId) {
  return http.delete('tenants/' + tenantId + '/' + metertype + '/' + meterId);
}

/** GET /meters/{id}/tenants?type=<metertype> -> tenants bound to the meter */
export function checkMeterTenantBinding(meterId, metertype) {
  return http.get('meters/' + meterId + '/tenants', { params: { type: metertype } });
}

// ---- tenant point binding ----

/** GET /tenants/{id}/points */
export function listTenantPoints(tenantId) {
  return http.get('tenants/' + tenantId + '/points');
}

/** POST /tenants/{id}/points, body {"data":{"point_id": n}}, 201 on success */
export function bindTenantPoint(tenantId, pointId) {
  return http.post('tenants/' + tenantId + '/points', { data: { point_id: pointId } });
}

/** DELETE /tenants/{id}/points/{pointId}, 204 on success */
export function unbindTenantPoint(tenantId, pointId) {
  return http.delete('tenants/' + tenantId + '/points/' + pointId);
}

// ---- tenant sensor binding ----

/** GET /tenants/{id}/sensors */
export function listTenantSensors(tenantId) {
  return http.get('tenants/' + tenantId + '/sensors');
}

/** POST /tenants/{id}/sensors, body {"data":{"sensor_id": n}}, 201 on success */
export function bindTenantSensor(tenantId, sensorId) {
  return http.post('tenants/' + tenantId + '/sensors', { data: { sensor_id: sensorId } });
}

/** DELETE /tenants/{id}/sensors/{sensorId}, 204 on success */
export function unbindTenantSensor(tenantId, sensorId) {
  return http.delete('tenants/' + tenantId + '/sensors/' + sensorId);
}

// ---- tenant working calendar binding ----

/** GET /tenants/{id}/workingcalendars */
export function listTenantWorkingCalendars(tenantId) {
  return http.get('tenants/' + tenantId + '/workingcalendars');
}

/** POST /tenants/{id}/workingcalendars, body {"data":{"working_calendar_id": n}}, 201 */
export function bindTenantWorkingCalendar(tenantId, workingCalendarId) {
  return http.post('tenants/' + tenantId + '/workingcalendars', {
    data: { working_calendar_id: workingCalendarId }
  });
}

/** DELETE /tenants/{id}/workingcalendars/{wcId}, 204 on success */
export function unbindTenantWorkingCalendar(tenantId, workingCalendarId) {
  return http.delete('tenants/' + tenantId + '/workingcalendars/' + workingCalendarId);
}

// ---- tenant command binding ----

/** GET /tenants/{id}/commands */
export function listTenantCommands(tenantId) {
  return http.get('tenants/' + tenantId + '/commands');
}

/** POST /tenants/{id}/commands, body {"data":{"command_id": n}}, 201 on success */
export function bindTenantCommand(tenantId, commandId) {
  return http.post('tenants/' + tenantId + '/commands', { data: { command_id: commandId } });
}

/** DELETE /tenants/{id}/commands/{cmdId}, 204 on success */
export function unbindTenantCommand(tenantId, commandId) {
  return http.delete('tenants/' + tenantId + '/commands/' + commandId);
}
