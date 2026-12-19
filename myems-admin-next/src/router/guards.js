import { getUser, removeUser } from '@/utils/storage';

/**
 * Global navigation guards, ported from the legacy $transitions.onStart /
 * onSuccess hooks in myems-admin/app/config.router.js (L1-L52).
 */
export function setupGuards(router) {
  router.beforeEach((to) => {
    if (to.meta && to.meta.requiresAuth === false) {
      return true;
    }
    const user = getUser();
    if (!user || user.is_admin === false) {
      // Mirror the legacy behavior: drop invalid session and back to login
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
