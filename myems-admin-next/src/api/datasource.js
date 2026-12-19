import http from './http';

/**
 * Data source APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/datasource/datasource.service.js).
 * No new API is introduced. Import posts the bare parsed object (no {"data"}
 * envelope) and clone posts {"data": null}, both like the legacy service.
 */

/** GET /datasources -> [{id, name, uuid, gateway, protocol, connection, last_seen_datetime, description}] */
export function listDataSources() {
  return http.get('datasources');
}

/** GET /datasources?q=<keyword> */
export function searchDataSources(keyword) {
  return http.get('datasources', { params: { q: keyword } });
}

/** GET /datasources/{id} */
export function getDataSource(id) {
  return http.get('datasources/' + id);
}

/** POST /datasources, 201 on success */
export function createDataSource(dataSource) {
  return http.post('datasources', { data: dataSource });
}

/** PUT /datasources/{id}, 200 on success (legacy sends the full row) */
export function updateDataSource(dataSource) {
  return http.put('datasources/' + dataSource.id, { data: dataSource });
}

/** DELETE /datasources/{id}, 204 on success */
export function deleteDataSource(dataSource) {
  return http.delete('datasources/' + dataSource.id);
}

/** GET /datasources/{id}/export */
export function exportDataSource(dataSource) {
  return http.get('datasources/' + dataSource.id + '/export');
}

/** POST /datasources/import (bare JSON object, no envelope), 201 on success */
export function importDataSource(imported) {
  return http.post('datasources/import', imported);
}

/** POST /datasources/{id}/clone, body {"data": null}, 201 on success */
export function cloneDataSource(dataSource) {
  return http.post('datasources/' + dataSource.id + '/clone', { data: null });
}

/** GET /datasources/{id}/points -> points of one data source */
export function listDataSourcePoints(dataSourceId) {
  return http.get('datasources/' + dataSourceId + '/points');
}
