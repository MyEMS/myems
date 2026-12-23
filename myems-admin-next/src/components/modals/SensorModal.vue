<template>
  <!-- Add/edit dialog for one sensor, a port of
       views/settings/sensor/sensor.model.html + ModalAdd/EditSensorCtrl.
       name is required, description is optional; Save stays disabled while
       the name is empty (legacy form_sensor.$invalid). -->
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
              {{ t(operation === 'add' ? 'SENSOR.ADD_SENSOR' : 'SENSOR.EDIT_SENSOR') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.SENSOR_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.SENSOR_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              novalidate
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
                    :placeholder="t('SETTING.INPUT_SENSOR_NAME_PLACEHOLDER')"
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
                <label class="col-sm-4 control-label">
                  {{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.description"
                    type="text"
                    class="form-control"
                    :placeholder="t('SETTING.ENTER_DESCRIPTION')"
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
  sensor: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const model = reactive({
  id: props.sensor ? props.sensor.id : undefined,
  name: props.sensor ? props.sensor.name : '',
  description: props.sensor ? props.sensor.description : ''
});

const nameDirty = ref(false);

const canSave = computed(() => Boolean(model.name));

function ok() {
  const payload = {
    name: model.name,
    description: model.description
  };
  if (model.id !== null && model.id !== undefined) {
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
