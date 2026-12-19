<template>
  <!-- Generic JSON export dialog, a port of views/common/export.html +
       ModalExportCtrl. Read-only textarea + "Copy": clipboard via
       navigator.clipboard with the legacy temp-input/execCommand fallback,
       then a TOASTER.COPY_SUCCESS toast. ok() closes the dialog (uib-modal). -->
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
            <h4 class="modal-title" />
          </div>
          <div class="modal-body">
            <CollapseAlert
              v-if="description"
              :text="description"
              :more-text="descriptionMore"
            />
            <div class="row">
              <div class="col-sm-12">
                <textarea
                  :value="exportdata"
                  rows="22"
                  cols="100"
                  class="form-control"
                  readonly
                />
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button
              type="button"
              class="btn btn-white"
              @click="cancel"
            >
              {{ t('SETTING.CANCEL') }}
            </button>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="!exportdata"
              @click="copy"
            >
              {{ t('SETTING.COPY') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from './CollapseAlert.vue';
import { useToaster } from '@/composables/useToaster';

const props = defineProps({
  exportdata: { type: String, default: '' },
  description: { type: String, default: '' },
  descriptionMore: { type: String, default: '' }
});

const emit = defineEmits(['close']);

const { t } = useI18n();
const toaster = useToaster();

function copy() {
  const value = props.exportdata;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(value).catch(() => legacyCopy(value));
  } else {
    legacyCopy(value);
  }
  toaster.pop({
    type: 'success',
    title: t('TOASTER.SUCCESS_TITLE'),
    body: t('TOASTER.COPY_SUCCESS'),
    showCloseButton: true
  });
  emit('close');
}

// legacy ModalExportCtrl copy path (execCommand on a temp input)
function legacyCopy(value) {
  const tempInput = document.createElement('input');
  tempInput.value = value;
  document.body.appendChild(tempInput);
  tempInput.select();
  document.execCommand('copy');
  document.body.removeChild(tempInput);
}

function cancel() {
  emit('close');
}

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
</style>
