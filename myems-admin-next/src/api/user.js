import http from './http';

/**
 * User / New User (approval) APIs, 1:1 against the existing myems-api
 * endpoints (see myems-admin/app/services/users/user/user.service.js). No new
 * API is introduced.
 *
 * GET /users -> [{id, name, display_name, uuid, email, phone, is_admin,
 *                 is_read_only, privilege, account_expiration_datetime,
 *                 password_expiration_datetime, is_locked}].
 * POST / PUT wrap the object in a {"data"} envelope (like most settings APIs).
 * resetpassword PUTs {"data": {name, password}}; unlock PUTs {"user": {...}}
 * exactly as the legacy service built it (the endpoint keys off the id).
 * The new user collection lives under /users/newusers, approval under
 * /users/newusers/{id}/approve ({"data": user}). listPrivileges feeds the
 * privilege select (GET /privileges) so this page stays self contained.
 */

// ---- users ----

/** GET /users -> [{id, name, display_name, email, phone, is_admin, is_read_only, privilege, ...}] */
export function listUsers() {
  return http.get('users');
}

/** GET /users?q=... -> same shape, server side filtered */
export function searchUsers(query) {
  return http.get('users', { params: { q: query } });
}

/** POST /users {data:user}, 201 on success */
export function createUser(user) {
  return http.post('users', { data: user });
}

/** PUT /users/{id} {data:user}, 200 on success */
export function updateUser(user) {
  return http.put('users/' + user.id, { data: user });
}

/** DELETE /users/{id}, 204 on success */
export function deleteUser(id) {
  return http.delete('users/' + id);
}

/** PUT /users/resetpassword {data:{name, password}}, 200 on success */
export function resetPassword(name, password) {
  return http.put('users/resetpassword', { data: { name, password } });
}

/** PUT /users/unlock/{id} {user}, 200 on success (legacy service sends the whole row) */
export function unlockUser(user) {
  return http.put('users/unlock/' + user.id, { user });
}

// ---- new users (approval queue) ----

/** GET /users/newusers -> [{id, name, display_name, uuid, email}] (no phone) */
export function listNewUsers() {
  return http.get('users/newusers');
}

/** DELETE /users/newusers/{id}, 204 on success */
export function deleteNewUser(id) {
  return http.delete('users/newusers/' + id);
}

/** PUT /users/newusers/{id}/approve {data:user}, 201 on success */
export function approveUser(user) {
  return http.put('users/newusers/' + user.id + '/approve', { data: user });
}

// ---- privileges (select source) ----

/** GET /privileges -> [{id, name, ...}] */
export function listPrivileges() {
  return http.get('privileges');
}
