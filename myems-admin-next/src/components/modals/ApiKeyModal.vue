<template>
  <!-- Add/edit dialog for one API key, a port of
       views/users/apikey/apikey.model.html + ModalAddApiKeyCtrl /
       ModalEditApiKeyCtrl.  The legacy token field is ng-show="flag" and flag
       is always false in both controllers, and the #spacetree div is never
       populated, so neither is rendered here (matching the real legacy UI).
       The visible fields are: name (required), a read-only created time and an
       editable expires time.  The legacy date-range-picker (singleDatePicker +
       timePicker, YYYY-MM-DD HH:mm:ss) is replaced by a native datetime-local
       input, so no new npm dependency; the API expects YYYY-MM-DDTHH:MM:SS,
       which toApiValue restores from the input value. -->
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
              {{ t(operation === 'add' ? 'USER.ADD_API_KEY' : 'USER.EDIT_API_KEY') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <form
              class="form-horizontal"
              role="form"
              novalidate
              @submit.prevent
            >
              <!-- name -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-7">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    @blur="dirty.name = true"
                  >
                  <div
                    v-if="dirty.name && !model.name"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.NOT_NULLABLE') }}</small>
                  </div>
                </div>
              </div>
              <!-- created time (read only) -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.CREATED_TIME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-7">
                  <input
                    v-model="model.created_datetime"
                    type="datetime-local"
                    class="form-control"
                    disabled
                    :placeholder="t('SETTING.SELECT_DATE')"
                  >
                </div>
              </div>
              <!-- expires time (editable) -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.EXPIRES_TIME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-7">
                  <input
                    v-model="model.expires_datetime"
                    type="datetime-local"
                    class="form-control"
                    :placeholder="t('SETTING.SELECT_DATE')"
                    @blur="dirty.expires = true"
                  >
                  <div
                    v-if="dirty.expires && !model.expires_datetime"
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
import { computed, onBeforeUnmount, onMounted, reactive } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps({
  operation: { type: String, required: true },
  apiKey: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// trim the API value (YYYY-MM-DDTHH:MM:SS) down to the datetime-local format
function toInputValue(value) {
  return value ? String(value).substring(0, 16) : '';
}

// restore seconds so the API's "%Y-%m-%dT%H:%M:%S" parse succeeds
function toApiValue(value) {
  if (!value) return value;
  if (value.length >= 19) return value.substring(0, 19);
  if (value.length === 16) return value + ':00';
  return value;
}

// format a Date as a datetime-local value (YYYY-MM-DDTHH:mm)
function formatLocal(date) {
  const p = (n) => String(n).padStart(2, '0');
  return date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate()) +
    'T' + p(date.getHours()) + ':' + p(date.getMinutes());
}

const now = new Date();
const oneYear = new Date(now);
oneYear.setFullYear(now.getFullYear() + 1);

const model = reactive({
  id: props.apiKey ? props.apiKey.id : undefined,
  name: props.apiKey ? props.apiKey.name : '',
  // created time is display only; add defaults to now, edit restores the row
  created_datetime: props.apiKey && props.apiKey.created_datetime
    ? toInputValue(props.apiKey.created_datetime)
    : formatLocal(now),
  expires_datetime: props.apiKey && props.apiKey.expires_datetime
    ? toInputValue(props.apiKey.expires_datetime)
    : formatLocal(oneYear)
});

const dirty = reactive({ name: false, expires: false });

// legacy footer: disabled when the name is invalid or isButtonDisabled();
// isButtonDisabled is true when the name is empty or expires is before created
const canSave = computed(
  () =>
    Boolean(model.name) &&
    Boolean(model.expires_datetime) &&
    !(model.expires_datetime < model.created_datetime)
);

function buildPayload() {
  const payload = {
    name: model.name,
    expires_datetime: toApiValue(model.expires_datetime)
  };
  if (model.id !== undefined) {
    payload.id = model.id;
  }
  return payload;
}

function ok() {
  emit('save', buildPayload());
}

function cancel() {
  emit('cancel');
}

function onKeydown(event) {
  if (event.key === 'Escape') cancel();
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
