import { useUserStore } from '@/stores/user';

/**
 * Hide write actions for read-only administrators. The API still rejects
 * writes with API.INVALID_PRIVILEGE; this keeps the UI from offering them.
 */
export const writeDirective = {
  mounted(el) {
    apply(el);
  },
  updated(el) {
    apply(el);
  }
};

function apply(el) {
  const userStore = useUserStore();
  const readOnly = !!(userStore.currentUser && userStore.currentUser.is_read_only);
  if (readOnly) {
    el.setAttribute('data-readonly-hidden', 'true');
    el.style.display = 'none';
  } else if (el.getAttribute('data-readonly-hidden') === 'true') {
    el.removeAttribute('data-readonly-hidden');
    el.style.display = '';
  }
}
