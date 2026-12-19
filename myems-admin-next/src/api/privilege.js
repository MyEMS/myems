import http from './http';

/**
 * Privilege APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/users/privilege/privilege.service.js). No new
 * API is introduced.
 *
 * GET /privileges -> [{id, name, data}] where data is a JSON string such as
 * {"spaces":[1]}. POST / PUT wrap {name, data} in a {"data"} envelope; the
 * space selection tree in the dialog feeds the data field. DELETE returns 204
 * unless the privilege is still linked to a user, in which case the API
 * rejects it with API.THERE_IS_RELATION_WITH_USERS.
 */

/** GET /privileges -> [{id, name, data}] */
export function listPrivileges() {
  return http.get('privileges');
}

/** POST /privileges {data:{name, data}}, 201 on success */
export function createPrivilege(privilege) {
  return http.post('privileges', { data: privilege });
}

/** PUT /privileges/{id} {data:{name, data}}, 200 on success */
export function updatePrivilege(privilege) {
  return http.put('privileges/' + privilege.id, { data: privilege });
}

/** DELETE /privileges/{id}, 204 on success */
export function deletePrivilege(id) {
  return http.delete('privileges/' + id);
}
