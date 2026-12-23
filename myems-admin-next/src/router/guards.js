import { getUser, removeUser } from '@/utils/storage';
import { isCompleteAdminSession } from '@/utils/adminSession';

export { isCompleteAdminSession };

/**
 * Global navigation guards, ported from the legacy $transitions.onStart /
 * onSuccess hooks in myems-admin/app/config.router.js (L1-L52).
 */
export function setupGuards(router) {
  router.beforeEach((to) => {
    const user = getUser();
    if (to.meta && to.meta.requiresAuth === false) {
      // A live admin session should not sit on the login page: leaving the
      // admin layout used to drop the idle cookie and force a logout.
      if (to.name === 'login' && isCompleteAdminSession(user)) {
        return { path: '/settings/space' };
      }
      return true;
    }
    if (!isCompleteAdminSession(user)) {
      // Drop incomplete or non-admin local sessions and return to login
      removeUser();
      return { name: 'login' };
    }
    return true;
  });

  router.afterEach(() => {
    // Reset scroll position after navigation (double rAF like the legacy code)
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      if (document.body) {
        document.body.scrollTop = 0;
      }
      if (document.documentElement) {
        document.documentElement.scrollTop = 0;
      }
      const pageWrapper = document.getElementById('page-wrapper');
      if (pageWrapper) {
        pageWrapper.scrollTop = 0;
      }
      requestAnimationFrame(() => {
        const wrapper = document.getElementById('page-wrapper');
        if (wrapper) {
          wrapper.scrollTop = 0;
        }
      });
    });
  });
}
