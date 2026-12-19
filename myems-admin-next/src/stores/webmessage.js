import { defineStore } from 'pinia';
import { getStatusNewResult } from '@/api/webmessage';

/**
 * Unread web messages (FDD alarms) shown by the top navbar bell dropdown.
 * Polling cadence and semantics follow the legacy LoginController:
 * GET /webmessagesnew once on load and then every minute while the
 * authenticated area is mounted; errors silently keep the previous list.
 */
export const useWebMessageStore = defineStore('webmessage', {
  state: () => ({
    messages: [],
    timer: null
  }),
  getters: {
    count: (state) => state.messages.length
  },
  actions: {
    async fetch() {
      try {
        const response = await getStatusNewResult();
        this.messages = Array.isArray(response.data) ? response.data : [];
      } catch {
        // legacy callback ignored non-200 responses
      }
    },
    startPolling() {
      this.stopPolling();
      this.fetch();
      this.timer = setInterval(() => this.fetch(), 1000 * 60);
    },
    stopPolling() {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    }
  }
});
