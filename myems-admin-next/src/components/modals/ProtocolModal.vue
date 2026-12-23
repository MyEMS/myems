<template>
  <!-- Add/edit dialog for one protocol, a port of
       views/settings/protocol/protocol.model.html + ModalAdd/EditProtocolCtrl.
       name and code are both required (code has the legacy required check
       without an inline hint, so the hint box only covers name). Save is
       disabled while either field is empty (legacy form.$invalid). -->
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
              {{ t(operation === 'add' ? 'PROTOCOL.ADD_PROTOCOL' : 'PROTOCOL.EDIT_PROTOCOL') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.PROTOCOL_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.PROTOCOL_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              @submit.prevent
            >
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('SETTING.NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_PROTOCOL_NAME_PLACEHOLDER')"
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
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('PROTOCOL.CODE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.code"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_PROTOCOL_CODE_PLACEHOLDER')"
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
import CollapseAlert from '@/components/CollapseAlert.vue';

const props = defineProps({
  operation: { type: String, required: true }, // 'add' | 'edit'
  protocol: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const model = reactive(
  props.protocol
    ? { ...props.protocol }
    : {
        name: '',
        code: ''
      }
);

const nameDirty = ref(false);

// Legacy form_protocol.$invalid: both name and code are required inputs
const canSave = computed(() => Boolean(model.name) && Boolean(model.code));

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
  background-color: rgba(0, 0, 0, 0.5);
  overflow-x: hidden;
  overflow-y: auto;
}
</style>
