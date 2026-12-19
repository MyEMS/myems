import http from './http';

/**
 * Distribution System / Distribution Circuit APIs, 1:1 against the existing
 * myems-api endpoints (see myems-admin/app/services/settings/distributionsystem/
 * distributionsystem.service.js, distributioncircuit.service.js and
 * distributioncircuitpoint.service.js). No new API is introduced.
 *
 * GET /distributionsystems returns full rows with the nested svg object
 * (including source_code), so the list tab needs no Quickmode and the edit
 * dialog / preview tab can read row.svg directly (unlike the svg page, whose
 * Quickmode rows omit source_code).
 *
 * Import posts the bare parsed object (no {"data"} envelope) and clone posts
 * {"data": null}, both like the legacy service. The circuit collection and
 * item endpoints live under /distributioncircuits (the legacy service built
 * them as getAPI()+'/distributioncircuits'; here the http baseURL already ends
 * with /api/ so a single relative segment is used).
 */

// ---- distribution systems ----

/** GET /distributionsystems -> [{id, name, uuid, svg:{id,name,uuid,source_code}, description}] */
export function listDistributionSystems() {
  return http.get('distributionsystems');
}

/** GET /distributionsystems?q=<keyword> */
export function searchDistributionSystems(keyword) {
  return http.get('distributionsystems', { params: { q: keyword } });
}

/** GET /distributionsystems/{id} */
export function getDistributionSystem(id) {
  return http.get('distributionsystems/' + id);
}

/** POST /distributionsystems {data:{name, svg_id, description}}, 201 on success */
export function createDistributionSystem(distributionSystem) {
  return http.post('distributionsystems', { data: distributionSystem });
}

/** PUT /distributionsystems/{id} {data:{...}}, 200 on success */
export function updateDistributionSystem(distributionSystem) {
  return http.put('distributionsystems/' + distributionSystem.id, { data: distributionSystem });
}

/** DELETE /distributionsystems/{id}, 204 on success */
export function deleteDistributionSystem(id) {
  return http.delete('distributionsystems/' + id);
}

/** GET /distributionsystems/{id}/export */
export function exportDistributionSystem(id) {
  return http.get('distributionsystems/' + id + '/export');
}

/** POST /distributionsystems/import (bare JSON object, no envelope), 201 on success */
export function importDistributionSystem(imported) {
  return http.post('distributionsystems/import', imported);
}

/** POST /distributionsystems/{id}/clone, body {"data": null}, 201 on success */
export function cloneDistributionSystem(id) {
  return http.post('distributionsystems/' + id + '/clone', { data: null });
}

// ---- distribution circuits ----

/** GET /distributioncircuits -> all circuits (each carries .distribution_system) */
export function listAllCircuits() {
  return http.get('distributioncircuits');
}

/** GET /distributionsystems/{id}/distributioncircuits -> circuits of one system */
export function listCircuitsBySystem(systemId) {
  return http.get('distributionsystems/' + systemId + '/distributioncircuits');
}

/** POST /distributioncircuits {data:{...}}, 201 on success */
export function createCircuit(circuit) {
  return http.post('distributioncircuits', { data: circuit });
}

/** PUT /distributioncircuits/{id} {data:{...}}, 200 on success */
export function updateCircuit(circuit) {
  return http.put('distributioncircuits/' + circuit.id, { data: circuit });
}

/** DELETE /distributioncircuits/{id}, 204 on success */
export function deleteCircuit(id) {
  return http.delete('distributioncircuits/' + id);
}

// ---- distribution circuit points (bind / unbind) ----

/** GET /distributioncircuits/{id}/points -> bound points of one circuit */
export function listCircuitPoints(circuitId) {
  return http.get('distributioncircuits/' + circuitId + '/points');
}

/** POST /distributioncircuits/{id}/points {data:{point_id}}, 201 on success */
export function bindCircuitPoint(circuitId, pointId) {
  return http.post('distributioncircuits/' + circuitId + '/points', { data: { point_id: pointId } });
}

/** DELETE /distributioncircuits/{circuitId}/points/{pointId}, 204 on success */
export function unbindCircuitPoint(circuitId, pointId) {
  return http.delete('distributioncircuits/' + circuitId + '/points/' + pointId);
}
