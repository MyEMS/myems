import { reactive } from 'vue';

/**
 * Minimal toaster service replicating js/plugins/toastr/toastr.min.js
 * (angular-toaster) used by the legacy admin:
 * - same defaults: 5s timeout, top-right position, tap-to-dismiss,
 *   pause the timer while the mouse hovers the toast
 * - pop({ type, title, body, showCloseButton }) signature is unchanged,
 *   so call sites port 1:1 from login.controller.js
 * The visual DOM/CSS classes match the angular template so the migrated
 * toastr.min.css renders identically.
 */

const DEFAULT_TIMEOUT = 5000;

const state = reactive({ toasts: [], nextId: 1 });

function schedule(toast) {
  toast.expireAt = Date.now() + toast.timeout;
  toast.timer = setTimeout(() => remove(toast.id), toast.timeout);
}

function remove(id) {
  const index = state.toasts.findIndex((toast) => toast.id === id);
  if (index >= 0) {
    const toast = state.toasts[index];
    if (toast.timer) {
      clearTimeout(toast.timer);
    }
    state.toasts.splice(index, 1);
  }
}

function pause(toast) {
  if (toast.timer) {
    clearTimeout(toast.timer);
    toast.timer = null;
    toast.remaining = toast.expireAt - Date.now();
  }
}

function resume(toast) {
  if (!toast.timer && toast.timeout > 0) {
    const wait = toast.remaining > 0 ? toast.remaining : toast.timeout;
    toast.expireAt = Date.now() + wait;
    toast.timer = setTimeout(() => remove(toast.id), wait);
  }
}

export function useToaster() {
  function pop(options) {
    const toast = {
      id: state.nextId,
      type: options.type || 'info',
      title: options.title || '',
      body: options.body || '',
      showCloseButton: options.showCloseButton === true,
      timeout: typeof options.timeout === 'number' ? options.timeout : DEFAULT_TIMEOUT,
      timer: null,
      expireAt: 0,
      remaining: 0
    };
    state.nextId += 1;
    // newest-on-top, same as the legacy toasterConfig
    state.toasts.unshift(toast);
    if (toast.timeout > 0) {
      schedule(toast);
    }
    return toast.id;
  }

  function clear() {
    [...state.toasts].forEach((toast) => remove(toast.id));
  }

  return { toasts: state.toasts, pop, remove, pause, resume, clear };
}
