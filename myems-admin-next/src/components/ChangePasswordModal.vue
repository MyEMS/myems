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
              {{ t('USER.CHANGE_PASSWORD') }}
            </h4>
          </div>
          <div class="modal-body">
            <form
              class="form-horizontal"
              role="form"
              @submit.prevent
            >
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('USER.USERNAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    :value="userName"
                    type="text"
                    class="form-control"
                    readonly
                  >
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('USER.OLD_PASSWORD') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="form.old_password"
                    type="password"
                    class="form-control"
                    @blur="touched.old_password = true"
                  >
                  <div
                    v-if="touched.old_password && !form.old_password"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('USER.INPUT_PASSWORD') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('USER.NEW_PASSWORD') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="form.new_password"
                    type="password"
                    class="form-control"
                    @blur="touched.new_password = true"
                  >
                  <div
                    v-if="touched.new_password && !form.new_password"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('USER.INPUT_PASSWORD') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('USER.CONFIRM_PASSWORD') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="form.confirm_new_password"
                    type="password"
                    class="form-control"
                    @blur="touched.confirm_new_password = true"
                  >
                  <div
                    v-if="touched.confirm_new_password && !form.confirm_new_password"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('USER.INPUT_PASSWORD') }}</small>
                  </div>
                  <div
                    v-if="passwordMismatch"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('USER.DIFF_PASSWORD') }}</small>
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
              {{ t('COMMON.CANCEL') }}
            </button>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="!isValid || submitting"
              @click="submit"
            >
              {{ t('COMMON.SAVE') }}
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
import { changePassword } from '@/api/auth';
import { useUserStore } from '@/stores/user';
import { useToaster } from '@/composables/useToaster';

// "Change password" dialog, a port of the legacy
// views/users/user/change-password.model.html + ModalChangePasswordCtrl
// ($uibModal) flow in login.controller.js (L129-173).
// Legacy button labels SETTING.CANCEL/SETTING.SAVE attach to COMMON.* here.

const emit = defineEmits(['close']);

const { t } = useI18n();
const userStore = useUserStore();
const toaster = useToaster();

const form = reactive({ old_password: '', new_password: '', confirm_new_password: '' });
const touched = reactive({ old_password: false, new_password: false, confirm_new_password: false });
const submitting = ref(false);

const userName = computed(() =>
  userStore.currentUser ? userStore.currentUser.name : ''
);

const passwordMismatch = computed(
  () =>
    form.confirm_new_password.length > 0 && form.new_password !== form.confirm_new_password
);

const isValid = computed(
  () =>
    form.old_password.length > 0 &&
    form.new_password.length > 0 &&
    form.confirm_new_password.length > 0 &&
    !passwordMismatch.value
);

function cancel() {
  emit('close');
}

async function submit() {
  if (!isValid.value || submitting.value) {
    return;
  }
  submitting.value = true;
  const template = t('TOASTER.USER_PASSWORD');
  try {
    await changePassword(form.old_password, form.new_password);
    toaster.pop({
      type: 'success',
      title: t('TOASTER.SUCCESS_TITLE'),
      body: t('TOASTER.SUCCESS_UPDATE_BODY', { template }),
      showCloseButton: true
    });
  } catch (err) {
    toaster.pop({
      type: 'error',
      title: t('TOASTER.ERROR_UPDATE_BODY', { template }),
      body: t((err && err.description) || 'API.ERROR'),
      showCloseButton: true
    });
  } finally {
    submitting.value = false;
    // legacy dismisses the modal on ok() regardless of the API result
    emit('close');
  }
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
</style>
