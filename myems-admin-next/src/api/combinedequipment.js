import http from './http';

/**
 * Combined Equipment APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/combinedequipment/*.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * import posts the bare parsed object and clone posts {"data": null},
 * like the legacy services.
 * Binding endpoints:
 * - equipments:  GET/POST /combinedequipments/{id}/equipments,
 *                DELETE /combinedequipments/{id}/equipments/{eid}
 * - meters:      GET/POST /combinedequipments/{id}/{metertype},
 *                DELETE /{metertype}/{mid} where metertype is
 *                meters | virtualmeters | offlinemeters and the POST body
 *                carries meter_id / virtual_meter_id / offline_meter_id
 *                plus is_output
 * - data sources: GET/POST /combinedequipments/{id}/datasources,
 *                DELETE /datasources/{dsid} and the point list at
 *                GET /combinedequipments/{id}/datasourcepoints (used by the
 *                bind parameter dialog instead of the equipment addpoints /
 *                editpoints endpoints)
 * - parameters:  GET/POST /combinedequipments/{id}/parameters,
 *                PUT/DELETE /parameters/{pid}
 * - commands:    GET/POST /combinedequipments/{id}/commands,
 *                DELETE /commands/{cid}
 */

// ---- combined equipments ----

/** GET /combinedequipments -> [{id, name, is_input_counted, ...}] */
export function listCombinedEquipments() {
  return http.get('combinedequipments');
}

/** GET /combinedequipments?q=<keyword> */
export function searchCombinedEquipments(keyword) {
  return http.get('combinedequipments', { params: { q: keyword } });
}

/** POST /combinedequipments, 201 on success */
export function createCombinedEquipment(combinedequipment) {
  return http.post('combinedequipments', { data: combinedequipment });
}

/** PUT /combinedequipments/{id}, 200 on success (legacy sends the full row) */
export function updateCombinedEquipment(combinedequipment) {
  return http.put('combinedequipments/' + combinedequipment.id, { data: combinedequipment });
}

/** DELETE /combinedequipments/{id}, 204 on success */
export function deleteCombinedEquipment(combinedequipment) {
  return http.delete('combinedequipments/' + combinedequipment.id);
}

/** GET /combinedequipments/{id}/export */
export function exportCombinedEquipment(combinedequipment) {
  return http.get('combinedequipments/' + combinedequipment.id + '/export');
}

/** POST /combinedequipments/import (bare JSON object, no envelope), 201 on success */
export function importCombinedEquipment(imported) {
  return http.post('combinedequipments/import', imported);
}

/** POST /combinedequipments/{id}/clone, body {"data": null}, 201 on success */
export function cloneCombinedEquipment(combinedequipment) {
  return http.post('combinedequipments/' + combinedequipment.id + '/clone', { data: null });
}

// ---- combined equipment equipments ----

/** GET /combinedequipments/{id}/equipments */
export function listCombinedEquipmentsEquipments(combinedEquipmentId) {
  return http.get('combinedequipments/' + combinedEquipmentId + '/equipments');
}

/** POST /combinedequipments/{id}/equipments, 201 on success */
export function bindCombinedEquipmentEquipment(combinedEquipmentId, equipmentId) {
  return http.post('combinedequipments/' + combinedEquipmentId + '/equipments', {
    data: { equipment_id: equipmentId }
  });
}

/** DELETE /combinedequipments/{id}/equipments/{eid}, 204 on success */
export function unbindCombinedEquipmentEquipment(combinedEquipmentId, equipmentId) {
  return http.delete('combinedequipments/' + combinedEquipmentId + '/equipments/' + equipmentId);
}

// ---- combined equipment meters ----

/** GET /combinedequipments/{id}/{metertype} -> bound rows tagged by the caller */
export function listCombinedEquipmentMeters(combinedEquipmentId, metertype) {
  return http.get('combinedequipments/' + combinedEquipmentId + '/' + metertype);
}

/**
 * POST /combinedequipments/{id}/{metertype}, 201 on success.
 * Legacy CombinedEquipmentMeterService.addPair picks the id field by metertype.
 */
export function bindCombinedEquipmentMeter(combinedEquipmentId, metertype, meterId, isOutput) {
  let meter;
  if (metertype === 'meters') {
    meter = { meter_id: meterId, is_output: isOutput };
  } else if (metertype === 'virtualmeters') {
    meter = { virtual_meter_id: meterId, is_output: isOutput };
  } else {
    meter = { offline_meter_id: meterId, is_output: isOutput };
  }
  return http.post('combinedequipments/' + combinedEquipmentId + '/' + metertype, {
    data: meter
  });
}

/** DELETE /combinedequipments/{id}/{metertype}/{mid}, 204 on success */
export function unbindCombinedEquipmentMeter(combinedEquipmentId, metertype, meterId) {
  return http.delete(
    'combinedequipments/' + combinedEquipmentId + '/' + metertype + '/' + meterId
  );
}

/** GET /meters/{id}/combinedequipments?type=<metertype> -> combined equipments bound to the meter */
export function listMeterCombinedEquipments(meterId, metertype) {
  return http.get('meters/' + meterId + '/combinedequipments', { params: { type: metertype } });
}

// ---- combined equipment data sources ----

/** GET /combinedequipments/{id}/datasources */
export function listCombinedEquipmentDataSources(combinedEquipmentId) {
  return http.get('combinedequipments/' + combinedEquipmentId + '/datasources');
}

/** POST /combinedequipments/{id}/datasources, 201 on success */
export function bindCombinedEquipmentDataSource(combinedEquipmentId, dataSourceId) {
  return http.post('combinedequipments/' + combinedEquipmentId + '/datasources', {
    data: { data_source_id: dataSourceId }
  });
}

/** DELETE /combinedequipments/{id}/datasources/{dsid}, 204 on success */
export function unbindCombinedEquipmentDataSource(combinedEquipmentId, dataSourceId) {
  return http.delete('combinedequipments/' + combinedEquipmentId + '/datasources/' + dataSourceId);
}

/** GET /combinedequipments/{id}/datasourcepoints -> point options for parameters */
export function listCombinedEquipmentDataSourcePoints(combinedEquipmentId) {
  return http.get('combinedequipments/' + combinedEquipmentId + '/datasourcepoints');
}

// ---- combined equipment parameters ----

/** GET /combinedequipments/{id}/parameters */
export function listCombinedEquipmentParameters(combinedEquipmentId) {
  return http.get('combinedequipments/' + combinedEquipmentId + '/parameters');
}

/** POST /combinedequipments/{id}/parameters, 201 on success */
export function createCombinedEquipmentParameter(combinedEquipmentId, parameter) {
  return http.post('combinedequipments/' + combinedEquipmentId + '/parameters', {
    data: parameter
  });
}

/** PUT /combinedequipments/{id}/parameters/{pid}, 200 on success */
export function updateCombinedEquipmentParameter(combinedEquipmentId, parameter) {
  return http.put(
    'combinedequipments/' + combinedEquipmentId + '/parameters/' + parameter.id,
    { data: parameter }
  );
}

/** DELETE /combinedequipments/{id}/parameters/{pid}, 204 on success */
export function deleteCombinedEquipmentParameter(combinedEquipmentId, parameterId) {
  return http.delete('combinedequipments/' + combinedEquipmentId + '/parameters/' + parameterId);
}

// ---- combined equipment commands ----

/** GET /combinedequipments/{id}/commands */
export function listCombinedEquipmentCommands(combinedEquipmentId) {
  return http.get('combinedequipments/' + combinedEquipmentId + '/commands');
}

/** POST /combinedequipments/{id}/commands, 201 on success */
export function bindCombinedEquipmentCommand(combinedEquipmentId, commandId) {
  return http.post('combinedequipments/' + combinedEquipmentId + '/commands', {
    data: { command_id: commandId }
  });
}

/** DELETE /combinedequipments/{id}/commands/{cid}, 204 on success */
export function unbindCombinedEquipmentCommand(combinedEquipmentId, commandId) {
  return http.delete('combinedequipments/' + combinedEquipmentId + '/commands/' + commandId);
}
