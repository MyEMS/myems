import { i18n } from '@/locales';
import * as authApi from '@/api/auth';
import { useUserStore } from '@/stores/user';
import { useToaster } from '@/composables/useToaster';
import { setLoginCookie, removeLoginCookie } from '@/utils/storage';
import { isSessionExpiredDescription } from '@/utils/session';
import router from '@/router';

// Login/logout flow ported 1:1 from myems-admin/app/controllers/login/login.controller.js.
// Differences from the legacy code are only mechanical (angular-translate -> vue-i18n
// t(), $location.path -> router.push); all API calls, toasts and storage keys match.

const t = (key) => i18n.global.t(key);

function errorToast(titleKey, bodyKey) {
  useToaster().pop({
    type: 'error',
    title: t(titleKey),
    body: bodyKey ? t(bodyKey) : '',
    showCloseButton: true
  });
}

function successToast(bodyKey) {
  useToaster().pop({
    type: 'success',
    title: t('TOASTER.SUCCESS_TITLE'),
    body: t(bodyKey),
    showCloseButton: true
  });
}

/**
 * Submit the login form.
 * @param {{ name: string, password: string }} user legacy form model
 * @param {string} captcha user input of the canvas captcha
 * @param {string} captchaText generated captcha text
 * @param {Function} refreshCaptcha regenerate the canvas captcha
 * @returns {Promise<boolean>} whether the captcha check passed
 *          (200/401 results are surfaced through toasts, like the legacy toaster)
 */
export async function submitLogin(user, captcha, captchaText, refreshCaptcha) {
  const captchaValue = (captcha || '').toString();
  const captchaTextValue = (captchaText || '').toString();
  if (captchaValue.toLowerCase() !== captchaTextValue.toLowerCase()) {
    if (typeof refreshCaptcha === 'function') {
      refreshCaptcha();
    }
    errorToast('TOASTER.CAPTCHA_ERROR', null);
    return { captchaPassed: false };
  }

  const userStore = useUserStore();
  try {
    // Legacy maps the form field name -> account (trimmed); the backend matches
    // username / email / phone against it (myems-api core/user.py).
    const account = user && user.name ? user.name.trim() : '';
    const response = await authApi.login(account, user ? user.password : '');
    if (!response.data.is_admin) {
      // myems-api writes tbl_sessions before the admin UI can reject the
      // account. Drop that server session so a non-admin login does not
      // leave a live token behind.
      try {
        await authApi.logoutWithCredentials(response.data.uuid, response.data.token);
      } catch {
        // Local rejection still stands if the logout call fails.
      }
      errorToast(
        'TOASTER.LOGIN_FAILURE',
        'TOASTER.LOGIN_FAILED_WITHOUT_ADMINISTRATOR_PRIVILEGES'
      );
      return { captchaPassed: true, ok: false };
    }
    successToast('TOASTER.LOGIN_SUCCESS');
    userStore.signIn(response.data);
    // 5 minutes sliding expiry, refreshed by the layout heartbeat
    setLoginCookie(1000 * 60 * 5);
    router.push('/settings/space');
    return { captchaPassed: true, ok: true };
  } catch (err) {
    // Non-2xx: legacy shows LOGIN_FAILURE + t(response.data.description)
    errorToast('TOASTER.LOGIN_FAILURE', (err && err.description) || 'API.ERROR');
    return { captchaPassed: true, ok: false };
  } finally {
    if (typeof refreshCaptcha === 'function') {
      refreshCaptcha();
    }
  }
}

/**
 * Logout, identical behavior on success and failure: the local session is always
 * cleared and the user lands on /login (legacy login.controller.js L89-117).
 */
let loggingOut = false;

export async function logout() {
  if (loggingOut) {
    return;
  }
  loggingOut = true;
  const userStore = useUserStore();
  try {
    await authApi.logout();
    successToast('TOASTER.LOGOUT_SUCCESS');
  } catch (err) {
    // An expired server session is already gone; local cleanup still signs out.
    if (!isSessionExpiredDescription(err && err.description)) {
      errorToast('TOASTER.LOGOUT_FAILURE', (err && err.description) || 'API.ERROR');
    }
  } finally {
    userStore.signOut();
    removeLoginCookie();
    loggingOut = false;
    router.push('/login');
  }
}
