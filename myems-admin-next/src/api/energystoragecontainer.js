/**
 * Energy Storage Container API wrappers (myems-api/core/energystoragecontainer.py).
 *
 * Field contract:
 *   - GET /energystoragecontainers returns rows {id, name, uuid, rated_capacity,
 *     rated_power, contact, cost_center, description, qrcode} (contact /
 *     cost_center are embedded objects or null; the qrcode value is
 *     'energystoragecontainer:' + uuid and is not rendered, see the modal).
 *     GET /energystoragecontainers?q= searches name / description with the same
 *     projection.
 *   - POST / PUT wrap the payload as {data: {...}} and the API reads the flat
 *     *_id keys (contact_id, cost_center_id); PUT sends the whole row object
 *     back (uuid / qrcode included), exactly like the legacy angular.copy did.
 *     rated_capacity / rated_power must be numbers >= 0.
 *   - DELETE returns 204; export returns the bare object; import posts the bare
 *     parsed object (no envelope); clone posts {"data": null}.
 *   - Sub-devices live under /energystoragecontainers/{id}/{segment} with
 *     segment in powerconversionsystems / batteries / grids / loads / hvacs /
 *     firecontrols / dcdcs / stses (GET list, POST {data} -> 201, PUT /{did}
 *     {data} -> 200, DELETE /{did} -> 204). Their bound points live under
 *     .../{segment}/{did}/points (GET, POST {data:{point_id}} -> 201,
 *     DELETE /{pid} -> 204).
 *   - Data source binding lives under /energystoragecontainers/{id}/datasources
 *     (GET -> [{id, name, uuid}], POST {data:{data_source_id}} -> 201,
 *     DELETE /{dsid} -> 204); command binding under
 *     /energystoragecontainers/{id}/commands (POST {data:{command_id}} -> 201,
 *     DELETE /{cid} -> 204).
 *   - GET /energystoragecontainers/{id}/datasourcepoints lists the points of
 *     all data sources bound to the container (sub-device point dropdowns).
 *   - Schedules live under /energystoragecontainers/{id}/schedules: GET returns
 *     [{id, start_time_of_day, end_time_of_day, peak_type, power}] ordered by
 *     start_time_of_day (the time columns come back as strings), POST carries
 *     {data: {start_time_of_day, end_time_of_day, peak_type, power}} -> 201 and
 *     DELETE /{sid} -> 204. The legacy edit path (PUT) exists in the API but is
 *     never used by the page (the schedule tab has no edit button).
 *
 * listEnergyStorageContainers is shared with the energy storage power station
 * bind container tab (M40) and must keep its exported name.
 */
import http from './http';

// ---- energy storage container CRUD ----

export function listEnergyStorageContainers() {
  return http.get('energystoragecontainers');
}

export function searchEnergyStorageContainers(keyword) {
  return http.get('energystoragecontainers', { params: { q: keyword } });
}

export function createEnergyStorageContainer(data) {
  return http.post('energystoragecontainers', { data });
}

export function updateEnergyStorageContainer(container) {
  return http.put('energystoragecontainers/' + container.id, { data: container });
}

export function deleteEnergyStorageContainer(containerId) {
  return http.delete('energystoragecontainers/' + containerId);
}

export function exportEnergyStorageContainer(containerId) {
  return http.get('energystoragecontainers/' + containerId + '/export');
}

export function importEnergyStorageContainer(payload) {
  return http.post('energystoragecontainers/import', payload);
}

export function cloneEnergyStorageContainer(containerId) {
  return http.post('energystoragecontainers/' + containerId + '/clone', { data: null });
}

// ---- sub-devices (powerconversionsystems / batteries / grids / loads /
//      hvacs / firecontrols / dcdcs / stses) ----

export function listSubDevices(containerId, segment) {
  return http.get('energystoragecontainers/' + containerId + '/' + segment);
}

export function createSubDevice(containerId, segment, data) {
  return http.post('energystoragecontainers/' + containerId + '/' + segment, { data });
}

export function updateSubDevice(containerId, segment, deviceId, data) {
  return http.put(
    'energystoragecontainers/' + containerId + '/' + segment + '/' + deviceId,
    { data }
  );
}

export function deleteSubDevice(containerId, segment, deviceId) {
  return http.delete('energystoragecontainers/' + containerId + '/' + segment + '/' + deviceId);
}

// ---- sub-device point binding ----

export function listSubDevicePoints(containerId, segment, deviceId) {
  return http.get(
    'energystoragecontainers/' + containerId + '/' + segment + '/' + deviceId + '/points'
  );
}

export function bindSubDevicePoint(containerId, segment, deviceId, pointId) {
  return http.post(
    'energystoragecontainers/' + containerId + '/' + segment + '/' + deviceId + '/points',
    { data: { point_id: pointId } }
  );
}

export function unbindSubDevicePoint(containerId, segment, deviceId, pointId) {
  return http.delete(
    'energystoragecontainers/' + containerId + '/' + segment + '/' + deviceId + '/points/' + pointId
  );
}

// ---- data source binding ----

export function listEnergyStorageContainerDataSources(containerId) {
  return http.get('energystoragecontainers/' + containerId + '/datasources');
}

export function bindEnergyStorageContainerDataSource(containerId, dataSourceId) {
  return http.post('energystoragecontainers/' + containerId + '/datasources', {
    data: { data_source_id: dataSourceId }
  });
}

export function unbindEnergyStorageContainerDataSource(containerId, dataSourceId) {
  return http.delete('energystoragecontainers/' + containerId + '/datasources/' + dataSourceId);
}

// ---- data source points of the container (sub-device point dropdowns) ----

export function listEnergyStorageContainerDataSourcePoints(containerId) {
  return http.get('energystoragecontainers/' + containerId + '/datasourcepoints');
}

// ---- command binding ----

export function listEnergyStorageContainerCommands(containerId) {
  return http.get('energystoragecontainers/' + containerId + '/commands');
}

export function bindEnergyStorageContainerCommand(containerId, commandId) {
  return http.post('energystoragecontainers/' + containerId + '/commands', {
    data: { command_id: commandId }
  });
}

export function unbindEnergyStorageContainerCommand(containerId, commandId) {
  return http.delete('energystoragecontainers/' + containerId + '/commands/' + commandId);
}

// ---- schedules ----

export function listEnergyStorageContainerSchedules(containerId) {
  return http.get('energystoragecontainers/' + containerId + '/schedules');
}

export function createEnergyStorageContainerSchedule(containerId, data) {
  return http.post('energystoragecontainers/' + containerId + '/schedules', { data });
}

export function deleteEnergyStorageContainerSchedule(containerId, scheduleId) {
  return http.delete('energystoragecontainers/' + containerId + '/schedules/' + scheduleId);
}
