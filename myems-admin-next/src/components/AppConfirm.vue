<template>
  <div
    class="modal myems-modal"
    tabindex="-1"
    role="dialog"
    style="display: block"
    @click.self="cancel"
  >
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="inmodal">
          <div class="modal-header">
            <h4 class="modal-title">
              {{ title }}
            </h4>
          </div>
          <div class="modal-body text-center">
            <div class="confirm-icon">
              <i class="fa fa-exclamation-triangle" />
            </div>
            <p class="confirm-text">
              {{ text }}
            </p>
          </div>
          <div class="modal-footer">
            <button
              type="button"
              class="btn btn-white"
              @click="cancel"
            >
              {{ cancelText }}
            </button>
            <button
              type="button"
              class="btn btn-danger"
              @click="confirm"
            >
              {{ confirmText }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted } from 'vue';

// Generic delete/confirm dialog replacing the legacy SweetAlert swal()
// (js/plugins/sweetalert/*) used by every myems-admin CRUD controller.
// Callers pass translated strings: SWEET.TITLE / SWEET.TEXT /
// SWEET.CONFIRM_BUTTON_TEXT / SWEET.CANCEL_BUTTON_TEXT.
// Visual style follows the migrated inmodal markup (same shell as
// ChangePasswordModal); the confirm button is btn-danger, matching the
// legacy #DD6B55 confirm color. closeOnConfirm/closeOnCancel semantics:
// any action dismisses immediately, the caller handles the API call.

defineProps({
  title: { type: String, required: true },
  text: { type: String, default: '' },
  confirmText: { type: String, required: true },
  cancelText: { type: String, required: true }
});

const emit = defineEmits(['confirm', 'cancel']);

function confirm() {
  emit('confirm');
}

function cancel() {
  emit('cancel');
}

// uib-modal defaults: ESC closes the dialog, body scroll is locked
function onKeydown(event) {
  if (event.key === 'Escape') {
    cancel();
  }
}

onMounted(() => {
  document.addEventListener('keydown', onKeydown);
  document.body.classList.add('modal-open');
});

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown);
  document.body.classList.remove('modal-open');
});
</script>

<style scoped>
.myems-modal {
  background-color: rgba(0, 0, 0, 0.5);
  overflow-x: hidden;
  overflow-y: auto;
}
.confirm-icon .fa {
  font-size: 42px;
  color: #f8ac59;
}
.confirm-text {
  margin-top: 12px;
  font-size: 14px;
}
</style>
