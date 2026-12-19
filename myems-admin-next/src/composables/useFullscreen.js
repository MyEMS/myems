import { onBeforeUnmount, onMounted, ref } from 'vue';

// Fullscreen toggle, a port of the fullscreen section in
// myems-admin/app/controllers/login/login.controller.js (L176-238),
// including the legacy webkit/moz/ms vendor fallbacks and the
// fullscreenchange listeners that keep the menu label in sync.

export function useFullscreen() {
  const isFullscreen = ref(false);

  function refreshState() {
    isFullscreen.value = !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );
  }

  function toggle() {
    if (isFullscreen.value) {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.msExitFullscreen) {
        document.msExitFullscreen();
      } else if (document.mozCancelFullScreen) {
        document.mozCancelFullScreen();
      } else if (document.webkitCancelFullScreen) {
        document.webkitCancelFullScreen();
      }
    } else {
      const docElm = document.documentElement;
      if (docElm.requestFullscreen) {
        docElm.requestFullscreen();
      } else if (docElm.msRequestFullscreen) {
        docElm.msRequestFullscreen();
      } else if (docElm.mozRequestFullScreen) {
        docElm.mozRequestFullScreen();
      } else if (docElm.webkitRequestFullScreen) {
        docElm.webkitRequestFullScreen();
      }
    }
  }

  onMounted(() => {
    document.addEventListener('fullscreenchange', refreshState);
    document.addEventListener('webkitfullscreenchange', refreshState);
    document.addEventListener('mozfullscreenchange', refreshState);
    document.addEventListener('MSFullscreenChange', refreshState);
    refreshState();
  });

  onBeforeUnmount(() => {
    document.removeEventListener('fullscreenchange', refreshState);
    document.removeEventListener('webkitfullscreenchange', refreshState);
    document.removeEventListener('mozfullscreenchange', refreshState);
    document.removeEventListener('MSFullscreenChange', refreshState);
  });

  return { isFullscreen, toggle };
}
