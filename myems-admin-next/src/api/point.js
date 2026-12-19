import http from './http';

/**
 * Point APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/datasource/point.service.js).
 * No new API is introduced. searchPoints keeps the legacy optional params:
 * q is only sent when the keyword is non-empty, data_source_id only when a
 * data source is selected.
 */

/** GET /points -> all points */
export function listPoints() {
  return http.get('points');
}

/** GET /points?q=<keyword>&data_source_id=<id> */
export function searchPoints(keyword, dataSourceId) {
  const params = {};
  if (keyword) {
    params.q = keyword;
  }
  if (dataSourceId) {
    params.data_source_id = dataSourceId;
  }
  return http.get('points', { params });
}

/** GET /datasources/{id}/points */
export function listPointsByDataSource(dataSourceId) {
  return http.get('datasources/' + dataSourceId + '/points');
}

/** POST /points, 201 on success */
export function createPoint(point) {
  return http.post('points', { data: point });
}

/** PUT /points/{id}, 200 on success (legacy sends the full row) */
export function updatePoint(point) {
  return http.put('points/' + point.id, { data: point });
}

/** DELETE /points/{id}, 204 on success */
export function deletePoint(point) {
  return http.delete('points/' + point.id);
}

/** GET /points/{id}/export */
export function exportPoint(point) {
  return http.get('points/' + point.id + '/export');
}

/** POST /points/import (bare JSON object, no envelope), 201 on success */
export function importPoint(imported) {
  return http.post('points/import', imported);
}

/** POST /points/{id}/clone, body {"data": null}, 201 on success */
export function clonePoint(point) {
  return http.post('points/' + point.id + '/clone', { data: null });
}
