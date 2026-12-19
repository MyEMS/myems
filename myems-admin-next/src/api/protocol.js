import http from './http';

/**
 * Protocol APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/protocol/protocol.service.js).
 * No new API is introduced. The legacy protocol page only uses plain CRUD:
 * it has no search box, export, import or clone button.
 */

/** GET /protocols -> [{id, name, code}] */
export function listProtocols() {
  return http.get('protocols');
}

/** POST /protocols, 201 on success */
export function createProtocol(protocol) {
  return http.post('protocols', { data: protocol });
}

/** PUT /protocols/{id}, 200 on success (legacy sends the full row) */
export function updateProtocol(protocol) {
  return http.put('protocols/' + protocol.id, { data: protocol });
}

/** DELETE /protocols/{id}, 204 on success */
export function deleteProtocol(protocol) {
  return http.delete('protocols/' + protocol.id);
}
