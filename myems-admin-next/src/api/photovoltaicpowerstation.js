/**
 * Photovoltaic Power Station API wrappers (myems-api/core/photovoltaicpowerstation.py).
 *
 * Field contract:
 *   - GET /photovoltaicpowerstations returns rows {id, name, uuid, station_code,
 *     address, latitude, longitude, rated_capacity, rated_power, contact,
 *     cost_center, svg, is_cost_data_displayed, phase_of_lifecycle, description,
 *     qrcode} (contact / cost_center / svg are embedded objects or null; the
 *     qrcode value is 'photovoltaicpowerstation:' + uuid and is not rendered,
 *     see the modal). GET /photovoltaicpowerstations?q= searches name / address
 *     / description with the same projection.
 *   - POST / PUT wrap the payload as {data: {...}} and the API reads the flat
 *     *_id keys (contact_id, cost_center_id, svg_id); PUT omits uuid.
 *   - DELETE returns 204; export returns the bare object; import posts the
 *     bare parsed object (no envelope); clone posts {"data": null}.
 *   - Sub-devices live under /photovoltaicpowerstations/{id}/{segment} with
 *     segment in grids / loads / invertors (GET list, POST {data} -> 201,
 *     PUT /{did} {data} -> 200, DELETE /{did} -> 204). Their bound points live
 *     under .../{segment}/{did}/points (GET, POST {data:{point_id}} -> 201,
 *     DELETE /{pid} -> 204).
 *   - Data source binding lives under /photovoltaicpowerstations/{id}/datasources
 *     (GET -> [{id, name, uuid}], POST {data:{data_source_id}} -> 201,
 *     DELETE /{dsid} -> 204). User binding lives under
 *     /photovoltaicpowerstations/{id}/users (GET -> [{id, name, uuid}],
 *     POST {data:{user_id}} -> 201, DELETE /{uid} -> 204).
 *   - GET /photovoltaicpowerstations/{id}/datasourcepoints lists the points of
 *     all data sources bound to the station (sub-device point dropdowns).
 */
import http from './http';

// ---- photovoltaic power station CRUD ----

export function listPhotovoltaicPowerStations() {
  return http.get('photovoltaicpowerstations');
}

export function searchPhotovoltaicPowerStations(keyword) {
  return http.get('photovoltaicpowerstations', { params: { q: keyword } });
}

export function createPhotovoltaicPowerStation(data) {
  return http.post('photovoltaicpowerstations', { data });
}

export function updatePhotovoltaicPowerStation(station) {
  return http.put('photovoltaicpowerstations/' + station.id, { data: station });
}

export function deletePhotovoltaicPowerStation(stationId) {
  return http.delete('photovoltaicpowerstations/' + stationId);
}

export function exportPhotovoltaicPowerStation(stationId) {
  return http.get('photovoltaicpowerstations/' + stationId + '/export');
}

export function importPhotovoltaicPowerStation(payload) {
  return http.post('photovoltaicpowerstations/import', payload);
}

export function clonePhotovoltaicPowerStation(stationId) {
  return http.post('photovoltaicpowerstations/' + stationId + '/clone', { data: null });
}

// ---- sub-devices (grids / loads / invertors) ----

export function listSubDevices(stationId, segment) {
  return http.get('photovoltaicpowerstations/' + stationId + '/' + segment);
}

export function createSubDevice(stationId, segment, data) {
  return http.post('photovoltaicpowerstations/' + stationId + '/' + segment, { data });
}

export function updateSubDevice(stationId, segment, deviceId, data) {
  return http.put('photovoltaicpowerstations/' + stationId + '/' + segment + '/' + deviceId, { data });
}

export function deleteSubDevice(stationId, segment, deviceId) {
  return http.delete('photovoltaicpowerstations/' + stationId + '/' + segment + '/' + deviceId);
}

// ---- sub-device point binding ----

export function listSubDevicePoints(stationId, segment, deviceId) {
  return http.get('photovoltaicpowerstations/' + stationId + '/' + segment + '/' + deviceId + '/points');
}

export function bindSubDevicePoint(stationId, segment, deviceId, pointId) {
  return http.post('photovoltaicpowerstations/' + stationId + '/' + segment + '/' + deviceId + '/points', {
    data: { point_id: pointId }
  });
}

export function unbindSubDevicePoint(stationId, segment, deviceId, pointId) {
  return http.delete(
    'photovoltaicpowerstations/' + stationId + '/' + segment + '/' + deviceId + '/points/' + pointId
  );
}

// ---- data source binding ----

export function listPhotovoltaicPowerStationDataSources(stationId) {
  return http.get('photovoltaicpowerstations/' + stationId + '/datasources');
}

export function bindPhotovoltaicPowerStationDataSource(stationId, dataSourceId) {
  return http.post('photovoltaicpowerstations/' + stationId + '/datasources', {
    data: { data_source_id: dataSourceId }
  });
}

export function unbindPhotovoltaicPowerStationDataSource(stationId, dataSourceId) {
  return http.delete('photovoltaicpowerstations/' + stationId + '/datasources/' + dataSourceId);
}

// ---- data source points of the station (sub-device point dropdowns) ----

export function listPhotovoltaicPowerStationDataSourcePoints(stationId) {
  return http.get('photovoltaicpowerstations/' + stationId + '/datasourcepoints');
}

// ---- user binding ----

export function listPhotovoltaicPowerStationUsers(stationId) {
  return http.get('photovoltaicpowerstations/' + stationId + '/users');
}

export function bindPhotovoltaicPowerStationUser(stationId, userId) {
  return http.post('photovoltaicpowerstations/' + stationId + '/users', {
    data: { user_id: userId }
  });
}

export function unbindPhotovoltaicPowerStationUser(stationId, userId) {
  return http.delete('photovoltaicpowerstations/' + stationId + '/users/' + userId);
}
