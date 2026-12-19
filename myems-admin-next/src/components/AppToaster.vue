<template>
  <div
    id="toast-container"
    class="toast-top-right"
  >
    <div
      v-for="toast in toasts"
      :key="toast.id"
      class="toast"
      :class="'toast-' + toast.type"
      @click="onTap(toast)"
      @mouseover="pause(toast)"
      @mouseout="resume(toast)"
    >
      <button
        v-if="toast.showCloseButton"
        type="button"
        class="toast-close-button"
        @click.stop="remove(toast.id)"
      >
        &times;
      </button>
      <div class="toast-title">
        {{ toast.title }}
      </div>
      <div class="toast-message">
        {{ toast.body }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { useToaster } from '@/composables/useToaster';

// Toaster container ported from the angular-toaster template
// (js/plugins/toastr/toastr.min.js), styled by the migrated toastr.min.css.
// tap-to-dismiss is enabled, matching the legacy default.

const { toasts, remove, pause, resume } = useToaster();

function onTap(toast) {
  remove(toast.id);
}
</script>
