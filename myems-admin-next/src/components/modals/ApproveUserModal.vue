<template>
  <!-- Approve new user dialog, a port of
       views/users/user/approve-user.html + ModalApproveUserCtrl.
       name / display_name / email are read-only (taken from the new user row);
       the admin decides is_admin / is_read_only / privilege and the two
       expiration datetimes. The legacy date-range-picker is replaced by a
       native datetime-local input (no new dependency). -->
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
              {{ t('USER.APPROVE_USER') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <form
              class="form-horizontal"
              role="form"
              novalidate
              @submit.prevent
            >
              <!-- name (read only) -->
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('USER.USERNAME') }}</label>
                <div class="col-sm-9">
                  <input
                    :value="model.name"
                    type="text"
                    class="form-control"
                    readonly
                  >
                </div>
              </div>
              <!-- display_name (read only) -->
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('USER.DISPLAY_NAME') }}</label>
                <div class="col-sm-9">
                  <input
                    :value="model.display_name"
                    type="text"
                    class="form-control"
                    readonly
                  >
                </div>
              </div>
              <!-- email (read only) -->
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('USER.EMAIL') }}</label>
                <div class="col-sm-9">
                  <input
                    :value="model.email"
                    type="email"
                    class="form-control"
                    readonly
                  >
                </div>
              </div>
              <!-- is_admin -->
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('USER.IS_ADMIN') }}</label>
                <div class="col-sm-9">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_approve_isadmin"
                      v-model="model.is_admin"
                      type="checkbox"
                    >
                    <label for="chk_approve_isadmin" />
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
                      id="chk_approve_isreadonly"
                      v-model="model.is_read_only"
                      type="checkbox"
                    >
                    <label for="chk_approve_isreadonly" />
                  </div>
                </div>
              </div>
              <!-- privilege (non-admin only) -->
              <div
                v-if="!model.is_admin"
                class="form-group"
              >
                <label class="col-sm-3 control-label">{{ t('USER.PRIVILEGE') }}</label>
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
                <label class="col-sm-3 control-label">{{ t('USER.ACCOUNT_EXPIRATION_DATETIME') }}</label>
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
                <label class="col-sm-3 control-label">{{ t('USER.PASSWORD_EXPIRATION_DATETIME') }}</label>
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

const props = defineProps({
  user: { type: Object, required: true },
  privileges: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const EMAIL_RE = /^[_a-z0-9-]+(\.[_a-z0-9-]+)*@[a-z0-9-]+(\.[a-z0-9-]+)*(\.[a-z]{2,4})$/;

function defaultExpiration() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
    'T' + p(d.getHours()) + ':' + p(d.getMinutes());
}

function toApiValue(value) {
  if (!value) return value;
  if (value.length >= 19) return value.substring(0, 19);
  if (value.length === 16) return value + ':00';
  return value;
}

const model = reactive({
  id: props.user.id,
  name: props.user.name || '',
  display_name: props.user.display_name || '',
  email: props.user.email || '',
  is_admin: false,
  is_read_only: false,
  privilege_id: null,
  account_expiration_datetime: defaultExpiration(),
  password_expiration_datetime: defaultExpiration()
});

const canSave = computed(
  () =>
    Boolean(model.name) &&
    Boolean(model.display_name) &&
    EMAIL_RE.test(String(model.email).toLowerCase()) &&
    Boolean(model.account_expiration_datetime) &&
    Boolean(model.password_expiration_datetime) &&
    (model.is_admin || (model.privilege_id !== null && model.privilege_id !== ''))
);

function ok() {
  const payload = {
    id: model.id,
    is_admin: model.is_admin,
    account_expiration_datetime: toApiValue(model.account_expiration_datetime),
    password_expiration_datetime: toApiValue(model.password_expiration_datetime)
  };
  if (model.is_admin) {
    payload.is_read_only = model.is_read_only;
  } else {
    payload.privilege_id = model.privilege_id;
  }
  emit('save', payload);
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
