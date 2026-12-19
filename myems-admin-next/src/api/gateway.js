import http from './http';

/**
 * Gateway APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/gateway/gateway.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * clone posts {"data": null}; import posts the bare parsed JSON object.
 */

/** GET /gateways -> [{id, name, uuid, token, last_seen_datetime, description}] */
export function listGateways() {
  return http.get('gateways');
}

/** GET /gateways?q=<keyword> */
export function searchGateways(keyword) {
  return http.get('gateways', { params: { q: keyword } });
}

/** GET /gateways/{id} -> single row (legacy getGateway) */
export function getGateway(gateway) {
  return http.get('gateways/' + gateway.id);
}

/** POST /gateways, 201 on success */
export function createGateway(gateway) {
  return http.post('gateways', { data: gateway });
}

/** PUT /gateways/{id}, 200 on success (legacy sends the full row) */
export function updateGateway(gateway) {
  return http.put('gateways/' + gateway.id, { data: gateway });
}

/** DELETE /gateways/{id}, 204 on success */
export function deleteGateway(gateway) {
  return http.delete('gateways/' + gateway.id);
}

/** GET /gateways/{id}/export -> the exportable JSON object */
export function exportGateway(gateway) {
  return http.get('gateways/' + gateway.id + '/export');
}

/** POST /gateways/import, bare JSON body (no {"data"} envelope), 201 on success */
export function importGateway(gatewayObject) {
  return http.post('gateways/import', gatewayObject);
}

/** POST /gateways/{id}/clone, body {"data": null}, 201 on success */
export function cloneGateway(gateway) {
  return http.post('gateways/' + gateway.id + '/clone', { data: null });
}
