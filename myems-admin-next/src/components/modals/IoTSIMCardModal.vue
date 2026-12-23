<template>
  <!-- Add/edit dialog for one IoT SIM card, a port of
       views/settings/iotsimcard/iotsimcard.model.html +
       ModalAdd/ModalEditIoTSIMCardCtrl. Two fields only: a required ICCID and
       an optional description (all other list columns are filled server-side).
       Save is disabled while ICCID is empty (legacy form_iotsimcard.$invalid).
       The parent closes the dialog and performs the API call (uib-modal
       semantics). -->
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
              {{ t(operation === 'add' ? 'IOTSIMCARD.ADD_IOTSIMCARD' : 'IOTSIMCARD.EDIT_IOTSIMCARD') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <form
              class="form-horizontal"
              @submit.prevent
            >
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('IOTSIMCARD.ICCID') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.iccid"
                    type="text"
                    class="form-control"
                    required
                    @input="iccidDirty = true"
                  >
                  <div
                    v-if="iccidDirty && !model.iccid"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('IOTSIMCARD.INPUT_ICCID') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('IOTSIMCARD.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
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
  iotsimcard: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Legacy add leaves iotsimcard undefined; edit seeds from the row. Operate on
// a copy so cancelling does not mutate the list row.
const model = reactive(props.iotsimcard ? { ...props.iotsimcard } : { iccid: '', description: '' });

const iccidDirty = ref(false);

// legacy ng-disabled="form_iotsimcard.$invalid" (only iccid is required)
const canSave = computed(() => !!model.iccid);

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
