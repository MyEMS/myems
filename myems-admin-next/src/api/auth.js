import http from './http';

/**
 * Authentication APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/login/login.service.js and
 *  myems-admin/app/services/users/user/user.service.js). No new API is introduced.
 */

/**
 * Login with an account string (username / email / phone, matched server-side)
 * and the password. Endpoint: PUT /users/login
 */
export function login(account, password) {
  return http.put(
    'users/login',
    { data: { account, password } },
    { skipAuth: true }
  );
}

/**
 * Terminate the current session on the server. Endpoint: PUT /users/logout
 */
export function logout() {
  // Session-expiry handling is skipped: an already-expired token makes logout
  // fail with USER_SESSION_NOT_FOUND, and the local cleanup still runs.
  return http.put('users/logout', { data: null }, { skipSessionExpire: true });
}

/**
 * Logout a session that was never stored locally, used when a non-admin
 * account authenticates and the admin UI must discard the new token.
 */
export function logoutWithCredentials(uuid, token) {
  return http.put(
    'users/logout',
    { data: null },
    {
      skipAuth: true,
      skipSessionExpire: true,
      headers: {
        'User-UUID': uuid,
        Token: token
      }
    }
  );
}

/**
 * Change the password of the current user. Endpoint: PUT /users/changepassword
 */
export function changePassword(oldPassword, newPassword) {
  return http.put('users/changepassword', {
    data: { old_password: oldPassword, new_password: newPassword }
  });
}
