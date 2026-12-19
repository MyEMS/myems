import http from './http';

/**
 * Equipment APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/equipment/*.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * import posts the bare parsed object and clone posts {"data": null},
 * like the legacy services.
 * Binding endpoints:
 * - meters:      GET/POST /equipments/{id}/{metertype}, DELETE /{metertype}/{mid}
 *                where metertype is meters | virtualmeters | offlinemeters
 *                and the POST body carries meter_id / virtual_meter_id /
 *                offline_meter_id plus is_output
 * - data sources: GET/POST /equipments/{id}/datasources, DELETE with the
 *                 data source id in the path
 * - parameters:  GET/POST /equipments/{id}/parameters, PUT/DELETE with the
 *                parameter id in the path
 * - commands:    GET/POST /equipments/{id}/commands, DELETE with the
 *                command id in the path
 * The parameter dialog point options come from the equipment-scoped
 * addpoints / editpoints endpoints (kept apart from the generic points list
 * because they already exclude points bound to the equipment).
 */

// ---- equipments ----

/** GET /equipments -> [{id, name, is_input_counted, is_output_counted, ...}] */
export function listEquipments() {
  return http.get('equipments');
}

/** GET /equipments?q=<keyword> */
export function searchEquipments(keyword) {
  return http.get('equipments', { params: { q: keyword } });
}

/** POST /equipments, 201 on success */
export function createEquipment(equipment) {
  return http.post('equipments', { data: equipment });
}

/** PUT /equipments/{id}, 200 on success (legacy sends the full row) */
export function updateEquipment(equipment) {
  return http.put('equipments/' + equipment.id, { data: equipment });
}

/** DELETE /equipments/{id}, 204 on success */
export function deleteEquipment(equipment) {
  return http.delete('equipments/' + equipment.id);
}

/** GET /equipments/{id}/export */
export function exportEquipment(equipment) {
  return http.get('equipments/' + equipment.id + '/export');
}

/** POST /equipments/import (bare JSON object, no envelope), 201 on success */
export function importEquipment(imported) {
  return http.post('equipments/import', imported);
}

/** POST /equipments/{id}/clone, body {"data": null}, 201 on success */
export function cloneEquipment(equipment) {
  return http.post('equipments/' + equipment.id + '/clone', { data: null });
}

// ---- equipment meters ----

/** GET /equipments/{id}/{metertype} -> bound rows tagged by the caller */
export function listEquipmentMeters(equipmentId, metertype) {
  return http.get('equipments/' + equipmentId + '/' + metertype);
}

/**
 * POST /equipments/{id}/{metertype}, 201 on success.
 * Legacy EquipmentMeterService.addPair picks the id field by metertype.
 */
export function bindEquipmentMeter(equipmentId, metertype, meterId, isOutput) {
  let meter;
  if (metertype === 'meters') {
    meter = { meter_id: meterId, is_output: isOutput };
  } else if (metertype === 'virtualmeters') {
    meter = { virtual_meter_id: meterId, is_output: isOutput };
  } else {
    meter = { offline_meter_id: meterId, is_output: isOutput };
  }
  return http.post('equipments/' + equipmentId + '/' + metertype, { data: meter });
}

/** DELETE /equipments/{id}/{metertype}/{mid}, 204 on success */
export function unbindEquipmentMeter(equipmentId, metertype, meterId) {
  return http.delete('equipments/' + equipmentId + '/' + metertype + '/' + meterId);
}

/** GET /meters/{id}/equipments?type=<metertype> -> equipments bound to the meter */
export function listMeterEquipments(meterId, metertype) {
  return http.get('meters/' + meterId + '/equipments', { params: { type: metertype } });
}

// ---- equipment data sources ----

/** GET /equipments/{id}/datasources */
export function listEquipmentDataSources(equipmentId) {
  return http.get('equipments/' + equipmentId + '/datasources');
}

/** POST /equipments/{id}/datasources, 201 on success */
export function bindEquipmentDataSource(equipmentId, dataSourceId) {
  return http.post('equipments/' + equipmentId + '/datasources', {
    data: { data_source_id: dataSourceId }
  });
}

/** DELETE /equipments/{id}/datasources/{dsid}, 204 on success */
export function unbindEquipmentDataSource(equipmentId, dataSourceId) {
  return http.delete('equipments/' + equipmentId + '/datasources/' + dataSourceId);
}

// ---- equipment parameters ----

/** GET /equipments/{id}/parameters */
export function listEquipmentParameters(equipmentId) {
  return http.get('equipments/' + equipmentId + '/parameters');
}

/** POST /equipments/{id}/parameters, 201 on success */
export function createEquipmentParameter(equipmentId, parameter) {
  return http.post('equipments/' + equipmentId + '/parameters', { data: parameter });
}

/** PUT /equipments/{id}/parameters/{pid}, 200 on success */
export function updateEquipmentParameter(equipmentId, parameter) {
  return http.put('equipments/' + equipmentId + '/parameters/' + parameter.id, {
    data: parameter
  });
}

/** DELETE /equipments/{id}/parameters/{pid}, 204 on success */
export function deleteEquipmentParameter(equipmentId, parameterId) {
  return http.delete('equipments/' + equipmentId + '/parameters/' + parameterId);
}

/** GET /equipments/{id}/addpoints -> point options for a new parameter */
export function listEquipmentAddPoints(equipmentId) {
  return http.get('equipments/' + equipmentId + '/addpoints');
}

/** GET /equipments/{id}/editpoints/{pid} -> point options while editing */
export function listEquipmentEditPoints(equipmentId, parameterId) {
  return http.get('equipments/' + equipmentId + '/editpoints/' + parameterId);
}

// ---- equipment commands ----

/** GET /equipments/{id}/commands */
export function listEquipmentCommands(equipmentId) {
  return http.get('equipments/' + equipmentId + '/commands');
}

/** POST /equipments/{id}/commands, 201 on success */
export function bindEquipmentCommand(equipmentId, commandId) {
  return http.post('equipments/' + equipmentId + '/commands', { data: { command_id: commandId } });
}

/** DELETE /equipments/{id}/commands/{cid}, 204 on success */
export function unbindEquipmentCommand(equipmentId, commandId) {
  return http.delete('equipments/' + equipmentId + '/commands/' + commandId);
}
