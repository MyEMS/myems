<template>
  <!-- Acknowledge dialog for one web message, a port of
       views/fdd/webmessage.model.html + ModalEditWebMessageCtrl. Legacy
       quirks kept: col-sm-4/8 layout, subject/message textareas are disabled
       (required has no effect on them in AngularJS since ngModel skips
       disabled controls, so only reply gates the save button) and the reply
       textarea carries the full-width rows="３" attribute value from the
       legacy markup (invalid, so the browser falls back to the default row
       count). -->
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
              {{ t('FDD.ACKNOWLEDGE_ALARM') }}
            </h4>
          </div>
          <div class="modal-body">
            <form
              class="form-horizontal"
              @submit.prevent
            >
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('FDD.TOPIC') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <textarea
                    v-model="model.subject"
                    rows="2"
                    type="text"
                    class="form-control"
                    disabled
                  />
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('FDD.ALARM_MESSAGE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <textarea
                    v-model="model.message"
                    rows="4"
                    type="text"
                    class="form-control"
                    disabled
                  />
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('FDD.ACKNOWLEDGE_MESSAGE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <textarea
                    v-model="model.reply"
                    rows="３"
                    type="text"
                    class="form-control"
                    @blur="touchedReply = true"
                  />
                  <div
                    v-if="touchedReply && !model.reply"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.NOT_NULLABLE') }}</small>
                  </div>
                </div>
              </div>
            </form>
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
              :disabled="!model.reply"
              @click="ok"
            >
              {{ t('SETTING.SAVE') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps({
  webmessage: { type: Object, required: true }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Legacy resolve copies the row (angular.copy) and the controller edits it in
// place; ok() closes with the whole object and WebMessageController then sets
// status = "acknowledged" before the PUT.
const model = reactive({ ...props.webmessage });

const touchedReply = ref(false);

function ok() {
  emit('save', { ...model });
}

function cancel() {
  emit('cancel');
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
  background: rgba(0, 0, 0, 0.5);
  overflow-x: hidden;
  overflow-y: auto;
}
</style>
