/**
 * Microgrid API wrappers (myems-api/core/microgrid.py).
 *
 * Field contract:
 *   - GET /microgrids returns rows {id, name, uuid, address, postal_code,
 *     latitude, longitude, rated_capacity, rated_power, contact, cost_center,
 *     serial_number, svg, is_cost_data_displayed, phase_of_lifecycle,
 *     description, qrcode} (contact / cost_center / svg are embedded objects or
 *     null); GET /microgrids?q= applies the same projection.
 *   - POST / PUT wrap the payload as {data: {...}} and the API reads the flat
 *     *_id keys (contact_id, cost_center_id, svg_id); PUT omits uuid.
 *   - DELETE returns 204; export returns the bare object; import posts the
 *     bare parsed object (no envelope); clone posts {"data": null}.
 *   - Sub-device CRUD lives under /microgrids/{mid}/{segment} with the same
 *     {data} envelope; point binding lives under
 *     /microgrids/{mid}/{segment}/{id}/points (POST {data:{point_id}}, DELETE
 *     returns 204).
 */
import http from './http';

// ---- microgrid CRUD ----

export function listMicrogrids() {
  return http.get('microgrids');
}

export function searchMicrogrids(keyword) {
  return http.get('microgrids', { params: { q: keyword } });
}

export function createMicrogrid(data) {
  return http.post('microgrids', { data });
}

export function updateMicrogrid(microgrid) {
  return http.put('microgrids/' + microgrid.id, { data: microgrid });
}

export function deleteMicrogrid(microgridId) {
  return http.delete('microgrids/' + microgridId);
}

export function exportMicrogrid(microgridId) {
  return http.get('microgrids/' + microgridId + '/export');
}

export function importMicrogrid(payload) {
  return http.post('microgrids/import', payload);
}

export function cloneMicrogrid(microgridId) {
  return http.post('microgrids/' + microgridId + '/clone', { data: null });
}

// ---- microgrid data source binding ----

export function listMicrogridDataSources(microgridId) {
  return http.get('microgrids/' + microgridId + '/datasources');
}

export function bindMicrogridDataSource(microgridId, dataSourceId) {
  return http.post('microgrids/' + microgridId + '/datasources', {
    data: { data_source_id: dataSourceId }
  });
}

export function unbindMicrogridDataSource(microgridId, dataSourceId) {
  return http.delete('microgrids/' + microgridId + '/datasources/' + dataSourceId);
}

// points of every data source bound to the microgrid (dropdown source in the
// sub-device dialogs)
export function listMicrogridDataSourcePoints(microgridId) {
  return http.get('microgrids/' + microgridId + '/datasourcepoints');
}

// ---- microgrid sensor binding ----

export function listMicrogridSensors(microgridId) {
  return http.get('microgrids/' + microgridId + '/sensors');
}

export function bindMicrogridSensor(microgridId, sensorId) {
  return http.post('microgrids/' + microgridId + '/sensors', {
    data: { sensor_id: sensorId }
  });
}

export function unbindMicrogridSensor(microgridId, sensorId) {
  return http.delete('microgrids/' + microgridId + '/sensors/' + sensorId);
}

// ---- microgrid user binding ----

export function listMicrogridUsers(microgridId) {
  return http.get('microgrids/' + microgridId + '/users');
}

export function bindMicrogridUser(microgridId, userId) {
  return http.post('microgrids/' + microgridId + '/users', {
    data: { user_id: userId }
  });
}

export function unbindMicrogridUser(microgridId, userId) {
  return http.delete('microgrids/' + microgridId + '/users/' + userId);
}

// ---- sub-device CRUD (segment: batteries / evchargers / generators / grids /
// heatpumps / loads / photovoltaics / powerconversionsystems) ----

export function listSubDevices(microgridId, segment) {
  return http.get('microgrids/' + microgridId + '/' + segment);
}

export function createSubDevice(microgridId, segment, data) {
  return http.post('microgrids/' + microgridId + '/' + segment, { data });
}

export function updateSubDevice(microgridId, segment, deviceId, data) {
  return http.put('microgrids/' + microgridId + '/' + segment + '/' + deviceId, { data });
}

export function deleteSubDevice(microgridId, segment, deviceId) {
  return http.delete('microgrids/' + microgridId + '/' + segment + '/' + deviceId);
}

// ---- sub-device data point binding ----

export function listSubDevicePoints(microgridId, segment, deviceId) {
  return http.get('microgrids/' + microgridId + '/' + segment + '/' + deviceId + '/points');
}

export function bindSubDevicePoint(microgridId, segment, deviceId, pointId) {
  return http.post('microgrids/' + microgridId + '/' + segment + '/' + deviceId + '/points', {
    data: { point_id: pointId }
  });
}

export function unbindSubDevicePoint(microgridId, segment, deviceId, pointId) {
  return http.delete(
    'microgrids/' + microgridId + '/' + segment + '/' + deviceId + '/points/' + pointId
  );
}
