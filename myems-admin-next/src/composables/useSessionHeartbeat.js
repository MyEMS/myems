import { onBeforeUnmount, onMounted } from 'vue';
import { getLoginCookie, setLoginCookie } from '@/utils/storage';

// Session heartbeat ported from myems-admin/app/controllers/login/login.controller.js
// (L259-304), active only while the admin layout is mounted (legacy skipped the
// check on /login and /dashboard paths):
// - is_logged_in cookie, 5 minutes sliding expiry
// - refreshed by any mousemove / mousedown
// - checked once per second; when missing the onExpired callback (logout) runs

const COOKIE_TTL_MILLIS = 1000 * 60 * 5;
const CHECK_INTERVAL_MILLIS = 1000;

export function useSessionHeartbeat(onExpired) {
  let checker = null;

  function renew() {
    setLoginCookie(COOKIE_TTL_MILLIS);
  }

  function tick() {
    if (getLoginCookie() == null) {
      onExpired();
    }
  }

  onMounted(() => {
    window.addEventListener('mousemove', renew);
    window.addEventListener('mousedown', renew);
    checker = setInterval(tick, CHECK_INTERVAL_MILLIS);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('mousemove', renew);
    window.removeEventListener('mousedown', renew);
    if (checker) {
      clearInterval(checker);
      checker = null;
    }
    // Keep the idle cookie until an explicit logout. Removing it here made a
    // visit to /login look like an expired session when the user came back.
  });

  return { renew };
}
