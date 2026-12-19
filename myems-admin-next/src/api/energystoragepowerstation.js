/**
 * Energy Storage Power Station API wrappers (myems-api/core/energystoragepowerstation.py).
 *
 * Field contract:
 *   - GET /energystoragepowerstations returns rows {id, name, uuid, address,
 *     latitude, longitude, latitude_point, longitude_point, rated_capacity,
 *     rated_power, contact, cost_center, svg, svg2..svg5,
 *     is_cost_data_displayed, phase_of_lifecycle, commissioning_date,
 *     description, qrcode} (contact / cost_center / svg* / *_point are embedded
 *     objects or null; commissioning_date is an ISO date string; the qrcode
 *     value is 'energystoragepowerstation:' + uuid and is not rendered, see the
 *     modal). GET /energystoragepowerstations?q= applies the same projection.
 *   - POST / PUT wrap the payload as {data: {...}} and the API reads the flat
 *     *_id keys (contact_id, cost_center_id, svg_id, svg2_id..svg5_id,
 *     latitude_point_id, longitude_point_id); PUT omits uuid.
 *   - DELETE returns 204; export returns the bare object; import posts the
 *     bare parsed object (no envelope); clone posts {"data": null}.
 *   - Container binding lives under /energystoragepowerstations/{id}/containers
 *     (GET -> [{id, name, uuid}], POST {data:{energy_storage_container_id}} ->
 *     201, DELETE /{cid} -> 204). User binding lives under
 *     /energystoragepowerstations/{id}/users (GET -> [{id, name, uuid}],
 *     POST {data:{user_id}} -> 201, DELETE /{uid} -> 204).
 */
import http from './http';

// ---- energy storage power station CRUD ----

export function listEnergyStoragePowerStations() {
  return http.get('energystoragepowerstations');
}

export function searchEnergyStoragePowerStations(keyword) {
  return http.get('energystoragepowerstations', { params: { q: keyword } });
}

export function createEnergyStoragePowerStation(data) {
  return http.post('energystoragepowerstations', { data });
}

export function updateEnergyStoragePowerStation(station) {
  return http.put('energystoragepowerstations/' + station.id, { data: station });
}

export function deleteEnergyStoragePowerStation(stationId) {
  return http.delete('energystoragepowerstations/' + stationId);
}

export function exportEnergyStoragePowerStation(stationId) {
  return http.get('energystoragepowerstations/' + stationId + '/export');
}

export function importEnergyStoragePowerStation(payload) {
  return http.post('energystoragepowerstations/import', payload);
}

export function cloneEnergyStoragePowerStation(stationId) {
  return http.post('energystoragepowerstations/' + stationId + '/clone', { data: null });
}

// ---- energy storage container binding ----

export function listEnergyStoragePowerStationContainers(stationId) {
  return http.get('energystoragepowerstations/' + stationId + '/containers');
}

export function bindEnergyStoragePowerStationContainer(stationId, containerId) {
  return http.post('energystoragepowerstations/' + stationId + '/containers', {
    data: { energy_storage_container_id: containerId }
  });
}

export function unbindEnergyStoragePowerStationContainer(stationId, containerId) {
  return http.delete('energystoragepowerstations/' + stationId + '/containers/' + containerId);
}

// ---- user binding ----

export function listEnergyStoragePowerStationUsers(stationId) {
  return http.get('energystoragepowerstations/' + stationId + '/users');
}

export function bindEnergyStoragePowerStationUser(stationId, userId) {
  return http.post('energystoragepowerstations/' + stationId + '/users', {
    data: { user_id: userId }
  });
}

export function unbindEnergyStoragePowerStationUser(stationId, userId) {
  return http.delete('energystoragepowerstations/' + stationId + '/users/' + userId);
}
