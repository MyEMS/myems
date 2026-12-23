<template>
  <!-- Add/edit dialog for one user, a port of
       views/users/user/user.model.html + ModalAddUserCtrl/ModalEditUserCtrl.
       Required: name (disabled on edit), display_name, a valid email, and (when
       not admin) a privilege. Password only shown on add. The legacy
       date-range-picker (with timePicker, YYYY-MM-DD HH:mm:ss) is replaced by a
       native datetime-local input, so no new npm dependency; the API expects
       "YYYY-MM-DDTHH:MM:SS", which toApiValue restores from the input value. -->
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
              {{ t(operation === 'add' ? 'USER.ADD_USER' : 'USER.EDIT_USER') }}(ID:{{ model.id }})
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
                  {{ t('USER.USERNAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    :disabled="operation === 'edit'"
                    @blur="dirty.name = true"
                  >
                  <div
                    v-if="dirty.name && !model.name"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_NAME') }}</small>
                  </div>
                </div>
              </div>
              <!-- password (add only) -->
              <template v-if="operation === 'add'">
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
                      maxlength="100"
                    >
                  </div>
                </div>
              </template>
              <!-- display_name -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('USER.DISPLAY_NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.display_name"
                    type="text"
                    class="form-control"
                    @blur="dirty.display_name = true"
                  >
                  <div
                    v-if="dirty.display_name && !model.display_name"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.NOT_NULLABLE') }}</small>
                  </div>
                </div>
              </div>
              <!-- email -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('USER.EMAIL') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.email"
                    type="email"
                    class="form-control"
                    @blur="dirty.email = true"
                  >
                  <div
                    v-if="dirty.email && !model.email"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('USER.INPUT_EMAIL') }}</small>
                  </div>
                  <div
                    v-if="dirty.email && model.email && !emailValid"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('USER.INVALID_EMAIL') }}</small>
                  </div>
                </div>
              </div>
              <!-- phone -->
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('USER.PHONE') }}</label>
                <div class="col-sm-9">
                  <input
                    v-model="model.phone"
                    type="tel"
                    class="form-control"
                    :placeholder="t('USER.INPUT_PHONE')"
                  >
                </div>
              </div>
              <!-- is_admin -->
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('USER.IS_ADMIN') }}</label>
                <div class="col-sm-9">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_user_isadmin"
                      v-model="model.is_admin"
                      type="checkbox"
                    >
                    <label for="chk_user_isadmin" />
                  </div>
                </div>
              </div>
              <!-- is_read_only (admin only) -->
              <div
                v-if="model.is_admin"
                class="form-group"
              >
                <label class="col-sm-3 control-label">{{ t('USER.IS_READ_ONLY') }}</label>
                <div class="col-sm-9">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_user_isreadonly"
                      v-model="model.is_read_only"
                      type="checkbox"
                    >
                    <label for="chk_user_isreadonly" />
                  </div>
                </div>
              </div>
              <!-- privilege (non-admin only) -->
              <div
                v-if="!model.is_admin"
                class="form-group"
              >
                <label class="col-sm-3 control-label">
                  {{ t('USER.PRIVILEGE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <select
                    v-model="model.privilege_id"
                    class="form-control"
                  >
                    <option
                      :value="null"
                      disabled
                      hidden
                    >
                      {{ t('COMMON.PLACEHOLDER') }}
                    </option>
                    <option
                      v-for="p in privileges"
                      :key="p.id"
                      :value="p.id"
                    >
                      {{ p.name }}
                    </option>
                  </select>
                </div>
              </div>
              <!-- account_expiration_datetime -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('USER.ACCOUNT_EXPIRATION_DATETIME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-5">
                  <input
                    v-model="model.account_expiration_datetime"
                    type="datetime-local"
                    class="form-control"
                    :placeholder="t('SETTING.SELECT_DATE')"
                  >
                </div>
              </div>
              <!-- password_expiration_datetime -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('USER.PASSWORD_EXPIRATION_DATETIME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-5">
                  <input
                    v-model="model.password_expiration_datetime"
                    type="datetime-local"
                    class="form-control"
                    :placeholder="t('SETTING.SELECT_DATE')"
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
import { computed, onBeforeUnmount, onMounted, reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import { useToaster } from '@/composables/useToaster';

const props = defineProps({
  operation: { type: String, required: true },
  user: { type: Object, default: null },
  privileges: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();
const toaster = useToaster();

const EMAIL_RE = /^[_a-z0-9-]+(\.[_a-z0-9-]+)*@[a-z0-9-]+(\.[a-z0-9-]+)*(\.[a-z]{2,4})$/;

// one year from now, local time, as the datetime-local value (YYYY-MM-DDTHH:mm)
function defaultExpiration() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
    'T' + p(d.getHours()) + ':' + p(d.getMinutes());
}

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

const model = reactive({
  id: props.user ? props.user.id : undefined,
  name: props.user ? props.user.name : '',
  password: '',
  display_name: props.user ? props.user.display_name : '',
  email: props.user ? props.user.email : '',
  phone: props.user && props.user.phone ? props.user.phone : '',
  is_admin: props.user ? Boolean(props.user.is_admin) : false,
  is_read_only: props.user ? (props.user.is_read_only == null ? false : Boolean(props.user.is_read_only)) : false,
  privilege_id: props.user && props.user.privilege ? props.user.privilege.id : null,
  account_expiration_datetime: props.user && props.user.account_expiration_datetime
    ? toInputValue(props.user.account_expiration_datetime)
    : defaultExpiration(),
  password_expiration_datetime: props.user && props.user.password_expiration_datetime
    ? toInputValue(props.user.password_expiration_datetime)
    : defaultExpiration()
});

const dirty = reactive({ name: false, display_name: false, email: false });

const emailValid = computed(() => EMAIL_RE.test(String(model.email).toLowerCase()));

// a privilege is required unless the account is admin; add also requires a
// password and both expiration timestamps (the API rejects empty values)
const canSave = computed(
  () =>
    Boolean(model.name) &&
    Boolean(model.display_name) &&
    emailValid.value &&
    Boolean(model.account_expiration_datetime) &&
    Boolean(model.password_expiration_datetime) &&
    (props.operation !== 'add' || Boolean(model.password)) &&
    (model.is_admin || model.privilege_id !== null)
);

function buildPayload() {
  const payload = {
    name: model.name,
    display_name: model.display_name,
    email: model.email,
    phone: model.phone,
    is_admin: model.is_admin,
    account_expiration_datetime: toApiValue(model.account_expiration_datetime),
    password_expiration_datetime: toApiValue(model.password_expiration_datetime)
  };
  if (model.id !== undefined) {
    payload.id = model.id;
  }
  if (props.operation === 'add') {
    payload.password = model.password;
  }
  // legacy ok(): admin drops privilege_id, non-admin drops is_read_only
  if (model.is_admin) {
    payload.is_read_only = model.is_read_only;
  } else {
    payload.privilege_id = model.privilege_id;
  }
  return payload;
}

function ok() {
  if (model.phone && model.phone.trim() && !/^\+?\d{8,}$/.test(model.phone.trim())) {
    const template = t('SETTING.USER');
    toaster.pop({
      type: 'error',
      title: t(props.operation === 'add' ? 'TOASTER.ERROR_ADD_BODY' : 'TOASTER.ERROR_UPDATE_BODY', { template }),
      body: t('TOASTER.ERROR_PHONE'),
      showCloseButton: true
    });
    return;
  }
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
