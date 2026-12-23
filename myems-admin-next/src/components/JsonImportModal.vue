<template>
  <!-- Generic JSON import dialog, a port of views/common/import.html +
       ModalImportCtrl. Optional collapsible description + a read-only format
       template block with a "Use Template" button that fills the textarea,
       mirroring the legacy import_template sample. On submit the text is
       parsed here (INVALID_FORMAT banner on failure) and the parent posts the
       bare parsed object (no {"data"} envelope). -->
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
            <div
              v-if="importTemplate"
              class="import-format-template m-b-sm"
            >
              <p>
                <strong>{{ t('SETTING.IMPORT_FORMAT_TEMPLATE') }}</strong>
                <span
                  v-if="importTemplateHint"
                  class="text-muted"
                >{{ importTemplateHint }}</span>
              </p>
              <div class="import-format-template-box">
                <pre class="m-b-none">{{ importTemplate }}</pre>
                <div class="import-format-template-actions">
                  <button
                    type="button"
                    class="btn btn-xs btn-primary"
                    @click="useTemplate"
                  >
                    {{ t('SETTING.USE_IMPORT_TEMPLATE') }}
                  </button>
                </div>
              </div>
            </div>
            <textarea
              v-model="data"
              :rows="importTemplate ? 12 : 22"
              cols="100"
              class="form-control"
            />
            <div
              v-if="error"
              class="alert alert-danger m-t-xs"
              role="alert"
            >
              {{ error }}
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
              v-write
              type="button"
              class="btn btn-primary"
              :disabled="!data"
              @click="ok"
            >
              {{ t('SETTING.IMPORT') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from './CollapseAlert.vue';
import { isImportPayload } from '@/utils/jsonImport';

const props = defineProps({
  description: { type: String, default: '' },
  descriptionMore: { type: String, default: '' },
  importTemplate: { type: String, default: '' },
  importTemplateHint: { type: String, default: '' }
});

const emit = defineEmits(['submit', 'close']);

const { t } = useI18n();

const data = ref('');
const error = ref('');

function useTemplate() {
  data.value = props.importTemplate;
  error.value = '';
}

function ok() {
  let parsed;
  try {
    parsed = JSON.parse(data.value);
  } catch {
    error.value = t('SETTING.INVALID_FORMAT');
    return;
  }
  if (!isImportPayload(parsed)) {
    error.value = t('SETTING.INVALID_FORMAT');
    return;
  }
  error.value = '';
  emit('submit', parsed);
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
.import-format-template-box pre {
  max-height: 220px;
  overflow: auto;
}
</style>
