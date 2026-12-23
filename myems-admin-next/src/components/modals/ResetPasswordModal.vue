<template>
  <!-- Reset password dialog, a port of
       views/users/user/reset-password.model.html + ModalResetPasswordCtrl.
       Username is read-only; the parent posts {name, password} to
       PUT /users/resetpassword. -->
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
              {{ t('USER.RESET_PASSWORD') }}
            </h4>
          </div>
          <div class="modal-body">
            <form
              class="form-horizontal"
              @submit.prevent
            >
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('USER.USERNAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    :value="model.name"
                    type="text"
                    class="form-control"
                    readonly
                  >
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
                    maxlength="100"
                  >
                </div>
              </div>
              <div class="hr-line-dashed" />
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
              :disabled="!model.password"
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
import { onBeforeUnmount, onMounted, reactive } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps({
  user: { type: Object, required: true }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const model = reactive({ name: props.user.name, password: '' });

function ok() {
  if (!model.password) {
    return;
  }
  emit('save', { name: model.name, password: model.password });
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
