import { i18n } from '@/locales';
import { useToaster } from '@/composables/useToaster';
import { getUser, removeLoginCookie, removeUser } from '@/utils/storage';

// myems-api does not use HTTP 401 for expired sessions. These description
// keys are the actual session-failure contract from useractivity.py / user.py.
const SESSION_EXPIRED_DESCRIPTIONS = new Set([
  'API.INVALID_TOKEN',
  'API.INVALID_USER_UUID',
  'API.ADMINISTRATOR_SESSION_NOT_FOUND',
  'API.ADMINISTRATOR_SESSION_TIMEOUT',
  'API.USER_SESSION_NOT_FOUND',
  'API.USER_SESSION_TIMEOUT'
]);

let handlingSessionExpiry = false;

export function isSessionExpiredDescription(description) {
  return SESSION_EXPIRED_DESCRIPTIONS.has(description);
}

/**
 * Drop the local admin session and return to the login page.
 * Used when myems-api reports that the server session is gone or expired.
 * Does not call PUT /users/logout: that request would fail with the same
 * session error and recurse through the HTTP interceptor.
 */
export async function expireLocalSession(description) {
  if (handlingSessionExpiry) {
    return;
  }
  handlingSessionExpiry = true;

  const hadSession = !!getUser();
  removeUser();
  removeLoginCookie();

  try {
    const { useUserStore } = await import('@/stores/user');
    useUserStore().signOut();
  } catch {
    // Pinia may not be installed yet during early bootstrap.
  }

  if (hadSession) {
    useToaster().pop({
      type: 'error',
      title: i18n.global.t('TOASTER.LOGIN_FAILURE'),
      body: i18n.global.t(description || 'API.ADMINISTRATOR_SESSION_TIMEOUT'),
      showCloseButton: true
    });

    try {
      const { default: router } = await import('@/router');
      if (router.currentRoute.value.name !== 'login') {
        await router.push({ name: 'login' });
      }
    } catch {
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }
  }

  handlingSessionExpiry = false;
}
