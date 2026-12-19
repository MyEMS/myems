import { defineStore } from 'pinia';
import { getLanguage, setLanguage } from '@/utils/storage';

/**
 * App shell UI state: sidebar minimize / off-canvas / current language.
 */
export const useAppStore = defineStore('app', {
  state: () => ({
    sidebarMinimized: false,
    offCanvasOpen: false,
    language: getLanguage()
  }),
  actions: {
    toggleSidebar() {
      this.sidebarMinimized = !this.sidebarMinimized;
    },
    toggleOffCanvas() {
      this.offCanvasOpen = !this.offCanvasOpen;
    },
    closeOffCanvas() {
      this.offCanvasOpen = false;
    },
    setLanguage(lang) {
      this.language = lang;
      setLanguage(lang);
    }
  }
});
