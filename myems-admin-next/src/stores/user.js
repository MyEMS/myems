import { defineStore } from 'pinia';
import { getUser, setUser, removeUser } from '@/utils/storage';

/**
 * Current user session store.
 * Persisted to localStorage under the legacy key myems_admin_ui_current_user
 * (full login response JSON: uuid, token, is_admin, name, display_name, ...).
 */
export const useUserStore = defineStore('user', {
  state: () => ({
    currentUser: getUser()
  }),
  getters: {
    isLoggedIn: (state) => !!(state.currentUser && state.currentUser.uuid && state.currentUser.token),
    isAdmin: (state) => !!(state.currentUser && state.currentUser.is_admin),
    isReadOnly: (state) => !!(state.currentUser && state.currentUser.is_read_only),
    uuid: (state) => (state.currentUser ? state.currentUser.uuid : null),
    token: (state) => (state.currentUser ? state.currentUser.token : null),
    displayName: (state) =>
      state.currentUser ? state.currentUser.display_name || state.currentUser.name : ''
  },
  actions: {
    loadFromStorage() {
      this.currentUser = getUser();
    },
    signIn(payload) {
      this.currentUser = payload;
      setUser(payload);
    },
    signOut() {
      this.currentUser = null;
      removeUser();
    }
  }
});
