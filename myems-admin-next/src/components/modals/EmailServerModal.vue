<template>
  <!-- Edit dialog for one email server, a port of
       views/settings/emailserver/emailserver.model.html +
       ModalAdd/EditEmailServerCtrl. The legacy markup uses col-sm-3/9 and the
       legacy form only gates on required + the native number/email input
       types, so the per-field hints follow that: an empty value shows the
       INPUT_* hint and a malformed value shows the INVALID_* hint. Save is
       disabled while form_emailserver.$invalid. -->
  <div
    class="modal myems-modal"
    tabindex="-1"
    role="dialog"
    style="display: block"
    @click.self="cancel"
  >
    <div class="modal-dialog modal-lg">
      <div class="modal-content">
        <div class="inmodal">
          <div class="modal-header">
            <h4 class="modal-title">
              {{ t(operation === 'add' ? 'SETTING.ADD_EMAIL_SERVER' : 'SETTING.EDIT_EMAIL_SERVER') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <form
              class="form-horizontal"
              @submit.prevent
            >
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.HOST') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.host"
                    type="text"
                    class="form-control"
                    @blur="touched.host = true"
                  >
                  <div
                    v-if="touched.host && !model.host"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_HOST') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.PORT') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.port"
                    type="number"
                    class="form-control"
                    @blur="touched.port = true"
                  >
                  <div
                    v-if="touched.port && !isNumber(model.port)"
                    class="m-t-xs"
                  >
                    <small
                      v-if="isEmpty(model.port)"
                      class="text-danger"
                    >{{ t('SETTING.INPUT_PORT') }}</small>
                    <small
                      v-else
                      class="text-danger"
                    >{{ t('SETTING.INVALID_PORT') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('SETTING.REQUIRES_AUTHENTICATION') }}</label>
                <div class="col-sm-9">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_emailserver_requires_authentication"
                      v-model="model.requires_authentication"
                      type="checkbox"
                    >
                    <label for="chk_emailserver_requires_authentication">{{ t('SETTING.REQUIRES_AUTHENTICATION') }}</label>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.USER_NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.user_name"
                    type="text"
                    class="form-control"
                    @blur="touched.user_name = true"
                  >
                  <div
                    v-if="touched.user_name && !model.user_name"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_USER_NAME') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('USER.PASSWORD') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.password"
                    type="password"
                    class="form-control"
                    @blur="touched.password = true"
                  >
                  <div
                    v-if="touched.password && !model.password"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_PASSWORD') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.FROM_ADDR') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.from_addr"
                    type="email"
                    class="form-control"
                    @blur="touched.from_addr = true"
                  >
                  <div
                    v-if="touched.from_addr && !isEmail(model.from_addr)"
                    class="m-t-xs"
                  >
                    <small
                      v-if="isEmpty(model.from_addr)"
                      class="text-danger"
                    >{{ t('SETTING.INPUT_FROM_ADDR') }}</small>
                    <small
                      v-else
                      class="text-danger"
                    >{{ t('SETTING.INVALID_FROM_ADDR') }}</small>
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
  operation: { type: String, required: true }, // 'add' | 'edit'
  emailserver: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Legacy ModalAddEmailServerCtrl starts from an empty scope; edit copies the
// row (the collection API already returns the decoded password).
const model = reactive(
  props.emailserver
    ? { ...props.emailserver }
    : {
        host: '',
        port: '',
        requires_authentication: false,
        user_name: '',
        password: '',
        from_addr: ''
      }
);

const touched = reactive({
  host: false,
  port: false,
  user_name: false,
  password: false,
  from_addr: false
});

function isEmpty(value) {
  return value === '' || value === null || value === undefined;
}

function isNumber(value) {
  return !isEmpty(value) && !Number.isNaN(Number(value));
}

// mirrors the native type="email" control validity used by the legacy form
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isEmail(value) {
  return !isEmpty(value) && EMAIL_RE.test(value);
}

// Legacy form_emailserver.$invalid: host / user_name / password are plain
// required inputs, port must parse and from_addr must satisfy type="email".
const canSave = computed(
  () =>
    Boolean(model.host) &&
    isNumber(model.port) &&
    Boolean(model.user_name) &&
    Boolean(model.password) &&
    isEmail(model.from_addr)
);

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
