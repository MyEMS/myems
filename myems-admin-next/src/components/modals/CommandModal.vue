<template>
  <!-- Add/edit dialog for one command, a port of
       views/settings/command/command.model.html + ModalAdd/EditCommandCtrl.
       name and payload are required (payload must be valid JSON, legacy
       json-syntax directive: empty is handled by required, non-empty must
       parse). topic shows a "*" in the legacy label but its input carries no
       `required` attribute, so the form does not enforce it (the API rejects
       an empty topic with INVALID_TOPIC instead); set_value and description are
       optional. The dead SETTING.INPUT_DESCRIPTION / COMMAND.INPUT_SET_VALUE
       error blocks in the legacy template never trigger (no required attr) and
       are not rendered here. Save is disabled while form_command.$invalid. -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_COMMAND' : 'SETTING.EDIT_COMMAND') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <form
              class="form-horizontal"
              @submit.prevent
            >
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    required
                    @blur="nameDirty = true"
                  >
                  <div
                    v-if="nameDirty && !model.name"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_NAME') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('COMMAND.TOPIC') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.topic"
                    type="text"
                    class="form-control"
                  >
                </div>
              </div>
              <div
                class="form-group"
                :class="{ 'has-error': payloadDirty && payloadInvalid }"
              >
                <label class="col-sm-3 control-label">
                  {{ t('COMMAND.PAYLOAD') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <textarea
                    v-model="model.payload"
                    rows="3"
                    class="form-control"
                    required
                    @blur="payloadDirty = true"
                  />
                  <div
                    v-if="payloadDirty && (!model.payload || payloadInvalid)"
                    class="m-t-xs"
                  >
                    <small
                      v-if="!model.payload"
                      class="text-danger"
                    >{{ t('COMMAND.INPUT_PAYLOAD') }}</small>
                    <small
                      v-if="model.payload && payloadInvalid"
                      class="text-danger"
                    >{{ t('COMMAND.INVALID_PAYLOAD_JSON') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('COMMAND.SET_VALUE') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.set_value"
                    type="number"
                    class="form-control"
                  >
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.description"
                    type="text"
                    class="form-control"
                  >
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
              :disabled="!canSave"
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
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps({
  operation: { type: String, required: true }, // 'add' | 'edit'
  command: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// set_value arrives from the API as a number or null; keep the raw value in the
// model and normalise it to number/null when emitting the payload.
const model = reactive(
  props.command
    ? { ...props.command }
    : {
        name: '',
        topic: '',
        payload: '',
        set_value: null,
        description: ''
      }
);

const nameDirty = ref(false);
const payloadDirty = ref(false);

// Legacy jsonSyntax directive: empty passes (required handles it), a
// non-empty value must parse as JSON.
const payloadInvalid = computed(() => {
  const value = model.payload;
  if (value === null || value === undefined || String(value).trim() === '') {
    return false;
  }
  try {
    JSON.parse(value);
    return false;
  } catch {
    return true;
  }
});

// form_command.$invalid -> only name and payload carry the `required` attr.
const canSave = computed(
  () => Boolean(model.name) && Boolean(model.payload) && !payloadInvalid.value
);

function normalizeSetValue(value) {
  if (value === '' || value === null || value === undefined) {
    return null;
  }
  const num = Number(value);
  return Number.isNaN(num) ? null : num;
}

function ok() {
  const payload = {
    name: model.name,
    topic: model.topic,
    payload: model.payload,
    set_value: normalizeSetValue(model.set_value),
    description: model.description
  };
  if (props.operation === 'edit') {
    payload.id = model.id;
  }
  emit('save', payload);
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
  background-color: rgba(0, 0, 0, 0.5);
  overflow-x: hidden;
  overflow-y: auto;
}
</style>
