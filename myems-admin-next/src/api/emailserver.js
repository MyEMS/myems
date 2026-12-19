import http from './http';

/**
 * Email server APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/emailserver/emailserver.service.js).
 * No new API is introduced. PUT keeps the {"data": {...}} envelope.
 *
 * Field contract (myems-api/core/emailserver.py):
 *   - rows carry id, host, port, requires_authentication (bool), user_name,
 *     password (base64-decoded by the API) and from_addr;
 *   - PUT validates host / port / from_addr always and user_name / password
 *     only when requires_authentication is true; requires_authentication must
 *     be a bool.
 *
 * The legacy service also exposes search / add / delete, but emailserver.html
 * has no search box and the add / delete buttons are commented out, so only
 * the operations the page actually wires (list + edit) are ported.
 */

/** GET /emailservers -> [{id, host, port, requires_authentication, user_name, password, from_addr}] */
export function listEmailServers() {
  return http.get('emailservers');
}

/** PUT /emailservers/{id}, 200 on success */
export function updateEmailServer(emailServer) {
  return http.put('emailservers/' + emailServer.id, { data: emailServer });
}
