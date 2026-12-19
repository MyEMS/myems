import http from './http';

/**
 * Store Type APIs, 1:1 against myems-admin storetype.service.js.
 * Simple CRUD with {"data": {...}} envelope.
 */

/** GET /storetypes -> [{id, name, description, simplified_code}] */
export function listStoreTypes() {
  return http.get('storetypes');
}

/** POST /storetypes, 201 on success */
export function createStoreType(data) {
  return http.post('storetypes', { data });
}

/** PUT /storetypes/{id}, 200 on success */
export function updateStoreType(data) {
  return http.put('storetypes/' + data.id, { data });
}

/** DELETE /storetypes/{id}, 204 on success */
export function deleteStoreType(id) {
  return http.delete('storetypes/' + id);
}
