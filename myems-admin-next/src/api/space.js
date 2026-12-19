import http from './http';

/**
 * Space APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/space/*.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * import posts the bare parsed object and clone posts {"data": null}.
 *
 * Binding endpoints (all follow the same pattern):
 *   GET    /spaces/{id}/{entityType}
 *   POST   /spaces/{id}/{entityType}   body: {"data": {"<entity>_id": n}}
 *   DELETE /spaces/{id}/{entityType}/{entityId}
 *
 * Meter binding has a 3-type variant (meters / virtualmeters / offlinemeters)
 * plus a check endpoint: GET /meters/{id}/spaces?type=<metertype>.
 *
 * Entity-list helpers (tenants, stores, etc.) are included here so that the
 * space binding tabs can load source lists without waiting for each entity
 * to get its own admin page in a later milestone.
 */

// ---- spaces CRUD ----

/** GET /spaces -> flat list of all spaces (id, name, parent_space, ...) */
export function listSpaces() {
  return http.get('spaces');
}

/** GET /spaces/{id}/children -> {"current": {...}, "children": [...]} */
export function getSpaceChildren(spaceId) {
  return http.get('spaces/' + spaceId + '/children');
}

/** GET /timezones -> [{id, name}] */
export function listTimezones() {
  return http.get('timezones');
}

/** POST /spaces, 201 on success */
export function createSpace(space) {
  return http.post('spaces', { data: space });
}

/** PUT /spaces/{id}, 200 on success */
export function updateSpace(space) {
  return http.put('spaces/' + space.id, { data: space });
}

/** DELETE /spaces/{id}, 204 on success */
export function deleteSpace(spaceId) {
  return http.delete('spaces/' + spaceId);
}

/** GET /spaces/{id}/export */
export function exportSpace(spaceId) {
  return http.get('spaces/' + spaceId + '/export');
}

/** POST /spaces/import (bare JSON object), 201 on success */
export function importSpace(imported) {
  return http.post('spaces/import', imported);
}

/** POST /spaces/{id}/clone, body {"data": null}, 201 on success */
export function cloneSpace(spaceId) {
  return http.post('spaces/' + spaceId + '/clone', { data: null });
}

// ---- space meter binding (3 metertypes) ----

/** GET /spaces/{id}/{metertype} -> bound meter rows */
export function listSpaceMeters(spaceId, metertype) {
  return http.get('spaces/' + spaceId + '/' + metertype);
}

/**
 * POST /spaces/{id}/{metertype}, 201 on success.
 * Body picks the id field by metertype (meter_id / virtual_meter_id / offline_meter_id).
 */
export function bindSpaceMeter(spaceId, metertype, meterId) {
  let body;
  if (metertype === 'meters') {
    body = { meter_id: meterId };
  } else if (metertype === 'virtualmeters') {
    body = { virtual_meter_id: meterId };
  } else {
    body = { offline_meter_id: meterId };
  }
  return http.post('spaces/' + spaceId + '/' + metertype, { data: body });
}

/** DELETE /spaces/{id}/{metertype}/{meterId}, 204 on success */
export function unbindSpaceMeter(spaceId, metertype, meterId) {
  return http.delete('spaces/' + spaceId + '/' + metertype + '/' + meterId);
}

/** GET /meters/{id}/spaces?type=<metertype> -> spaces bound to the meter */
export function listMeterSpaces(meterId, metertype) {
  return http.get('meters/' + meterId + '/spaces', { params: { type: metertype } });
}

// ---- generic space binding (used by 14 simple tabs) ----

// Entity type -> { pathSegment, idField }
const SPACE_BINDINGS = {
  equipments: { seg: 'equipments', field: 'equipment_id' },
  combinedequipments: { seg: 'combinedequipments', field: 'combined_equipment_id' },
  points: { seg: 'points', field: 'point_id' },
  sensors: { seg: 'sensors', field: 'sensor_id' },
  tenants: { seg: 'tenants', field: 'tenant_id' },
  stores: { seg: 'stores', field: 'store_id' },
  shopfloors: { seg: 'shopfloors', field: 'shopfloor_id' },
  energyflowdiagrams: { seg: 'energyflowdiagrams', field: 'energy_flow_diagram_id' },
  distributionsystems: { seg: 'distributionsystems', field: 'distribution_system_id' },
  workingcalendars: { seg: 'workingcalendars', field: 'working_calendar_id' },
  commands: { seg: 'commands', field: 'command_id' },
  energystoragepowerstations: { seg: 'energystoragepowerstations', field: 'energy_storage_power_station_id' },
  photovoltaicpowerstations: { seg: 'photovoltaicpowerstations', field: 'photovoltaic_power_station_id' },
  microgrids: { seg: 'microgrids', field: 'microgrid_id' }
};

/** GET /spaces/{id}/{entityType} -> bound rows */
export function listSpaceBound(spaceId, entityType) {
  const cfg = SPACE_BINDINGS[entityType];
  return http.get('spaces/' + spaceId + '/' + cfg.seg);
}

/** POST /spaces/{id}/{entityType}, 201 on success */
export function bindSpaceEntity(spaceId, entityType, entityId) {
  const cfg = SPACE_BINDINGS[entityType];
  const body = {};
  body[cfg.field] = entityId;
  return http.post('spaces/' + spaceId + '/' + cfg.seg, { data: body });
}

/** DELETE /spaces/{id}/{entityType}/{entityId}, 204 on success */
export function unbindSpaceEntity(spaceId, entityType, entityId) {
  const cfg = SPACE_BINDINGS[entityType];
  return http.delete('spaces/' + spaceId + '/' + cfg.seg + '/' + entityId);
}

// ---- entity list helpers ----
// These GET-all endpoints are needed by the space binding source panels.
// Each will be superseded by a dedicated api/<entity>.js when that admin page
// is implemented in a later milestone.

export function listAllTenants() {
  return http.get('tenants');
}

export function listAllStores() {
  return http.get('stores');
}

export function listAllShopfloors() {
  return http.get('shopfloors');
}

export function listAllMicrogrids() {
  return http.get('microgrids');
}

export function listAllEnergyStoragePowerStations() {
  return http.get('energystoragepowerstations');
}

export function listAllPhotovoltaicPowerStations() {
  return http.get('photovoltaicpowerstations');
}

export function listAllDistributionSystems() {
  return http.get('distributionsystems');
}

export function listAllEnergyFlowDiagrams() {
  return http.get('energyflowdiagrams');
}

export function listAllWorkingCalendars() {
  return http.get('workingcalendars');
}
