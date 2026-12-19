/**
 * Storage key constants and helpers.
 * Keys are intentionally identical to the legacy myems-admin (AngularJS) app so
 * that both UIs can share the same session during the migration period.
 */

const USER_KEY = 'myems_admin_ui_current_user';
const LANGUAGE_KEY = 'myems_admin_ui_language';
const LOGIN_COOKIE_KEY = 'is_logged_in';

export const DEFAULT_LANGUAGE = 'zh_CN';

export function getUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    // Corrupted entry, drop it
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

export function setUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function removeUser() {
  localStorage.removeItem(USER_KEY);
}

export function getLanguage() {
  return localStorage.getItem(LANGUAGE_KEY) || DEFAULT_LANGUAGE;
}

export function setLanguage(lang) {
  localStorage.setItem(LANGUAGE_KEY, lang);
}

/**
 * Sliding-expiry cookie heartbeat, same semantics as login.controller.js
 * in the legacy admin (is_logged_in, 5 minutes, refreshed by mouse activity).
 */
export function setLoginCookie(expireMillis) {
  const date = new Date();
  date.setTime(date.getTime() + expireMillis);
  document.cookie = LOGIN_COOKIE_KEY + '=true; expires=' + date.toUTCString() + '; path=/';
}

export function getLoginCookie() {
  const match = document.cookie
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(LOGIN_COOKIE_KEY + '='));
  return match ? match.substring(LOGIN_COOKIE_KEY.length + 1) : null;
}

export function removeLoginCookie() {
  document.cookie = LOGIN_COOKIE_KEY + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
}
