import http from './http';

/**
 * API Key APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/users/apikey/apikey.service.js). No new API is
 * introduced.
 *
 * GET /apikeys -> [{id, name, token, created_datetime, expires_datetime}] where
 * the datetimes are ISO strings trimmed to "YYYY-MM-DDTHH:mm:ss" (local time).
 * POST / PUT only read {name, expires_datetime} server side (the API generates
 * the token and the created time itself), which is why the legacy service
 * strips created_datetime before sending; the port simply omits it and never
 * sends the token. DELETE returns 204.
 */

/** GET /apikeys -> [{id, name, token, created_datetime, expires_datetime}] */
export function listApiKeys() {
  return http.get('apikeys');
}

/** POST /apikeys {data:{name, expires_datetime}}, 201 on success */
export function createApiKey(apiKey) {
  return http.post('apikeys', { data: apiKey });
}

/** PUT /apikeys/{id} {data:{name, expires_datetime}}, 200 on success */
export function updateApiKey(apiKey) {
  return http.put('apikeys/' + apiKey.id, { data: apiKey });
}

/** DELETE /apikeys/{id}, 204 on success */
export function deleteApiKey(id) {
  return http.delete('apikeys/' + id);
}
