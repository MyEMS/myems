<template>
  <!-- Add/edit dialog for one store type, a port of
       views/settings/store/storetype.model.html + ModalAdd/EditStoreTypeCtrl.
       Required: name, description, simplified_code. -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_STORE_TYPE' : 'SETTING.EDIT_STORE_TYPE') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.STORE_TYPE_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.STORE_TYPE_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              novalidate
              @submit.prevent
            >
              <!-- name -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.STORE_TYPE_NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_STORE_TYPE_NAME_PLACEHOLDER')"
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
              <div class="hr-line-dashed" />
              <!-- description -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.DESCRIPTION') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.description"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_STORE_TYPE_DESCRIPTION_PLACEHOLDER')"
                    @blur="dirty.description = true"
                  >
                  <div
                    v-if="dirty.description && !model.description"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.ENTER_DESCRIPTION') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <!-- simplified_code -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.STORE_TYPE_SIMPLIFIED_CODE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.simplified_code"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.ENTER_STORE_TYPE_SIMPLIFIED_CODE')"
                    @blur="dirty.simplified_code = true"
                  >
                  <div
                    v-if="dirty.simplified_code && !model.simplified_code"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.ENTER_STORE_TYPE_SIMPLIFIED_CODE') }}</small>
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
import CollapseAlert from '@/components/CollapseAlert.vue';

const props = defineProps({
  operation: { type: String, required: true },
  storeType: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const model = reactive({
  id: props.storeType ? props.storeType.id : undefined,
  name: props.storeType ? props.storeType.name : '',
  description: props.storeType ? props.storeType.description : '',
  simplified_code: props.storeType ? props.storeType.simplified_code : ''
});

const dirty = reactive({ name: false, description: false, simplified_code: false });

const canSave = computed(
  () => Boolean(model.name) && Boolean(model.description) && Boolean(model.simplified_code)
);

function ok() {
  const payload = {
    name: model.name,
    description: model.description,
    simplified_code: model.simplified_code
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
