import http from './http';

/**
 * IoT SIM Card APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/iotsimcard/iotsimcard.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope; the
 * card carries {iccid (required), description (optional)} plus server-side
 * read-only fields (imsi, operator, status, active/open/expiration time,
 * used/total traffic). The legacy service exposes searchIoTSIMCards but the
 * legacy page never calls it (the GET endpoint has no q parameter either),
 * so no search wrapper is ported. There is no import/export/clone endpoint.
 */

/** GET /iotsimcards -> [{id, iccid, imsi, operator, status, active_time,
 *  open_time, expiration_time, used_traffic, total_traffic, description}] */
export function listIoTSIMCards() {
  return http.get('iotsimcards');
}

/** POST /iotsimcards, 201 on success */
export function createIoTSIMCard(iotsimcard) {
  return http.post('iotsimcards', { data: iotsimcard });
}

/** PUT /iotsimcards/{id}, 200 on success (legacy sends the full row) */
export function updateIoTSIMCard(iotsimcard) {
  return http.put('iotsimcards/' + iotsimcard.id, { data: iotsimcard });
}

/** DELETE /iotsimcards/{id}, 204 on success */
export function deleteIoTSIMCard(iotsimcard) {
  return http.delete('iotsimcards/' + iotsimcard.id);
}
