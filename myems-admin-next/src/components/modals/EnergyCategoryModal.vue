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
              {{ t(operation === 'add' ? 'SETTING.ADD_CATEGORY' : 'SETTING.EDIT_CATEGORY') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.CATEGORY_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.CATEGORY_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              role="form"
              @submit.prevent
            >
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    :placeholder="t('SETTING.INPUT_CATEGORY_NAME_PLACEHOLDER')"
                    @blur="touched.name = true"
                  >
                  <div
                    v-if="touched.name && !model.name"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_NAME') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.UNIT') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.unit_of_measure"
                    type="text"
                    class="form-control"
                    :placeholder="t('SETTING.INPUT_CATEGORY_UNIT_PLACEHOLDER')"
                    @blur="touched.unit_of_measure = true"
                  >
                  <div
                    v-if="touched.unit_of_measure && !model.unit_of_measure"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_UNIT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.KGCE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.kgce"
                    type="number"
                    class="form-control"
                    step="any"
                    :placeholder="t('SETTING.INPUT_CATEGORY_KGCE_PLACEHOLDER')"
                    @blur="touched.kgce = true"
                  >
                  <div
                    v-if="touched.kgce && !model.kgce && model.kgce !== 0"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_KGCE') }}</small>
                  </div>
                  <div
                    v-if="touched.kgce && kgceInvalid"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INVALID_FORMAT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.KGCO2E') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.kgco2e"
                    type="number"
                    class="form-control"
                    step="any"
                    :placeholder="t('SETTING.INPUT_CATEGORY_KGCO2E_PLACEHOLDER')"
                    @blur="touched.kgco2e = true"
                  >
                  <div
                    v-if="touched.kgco2e && !model.kgco2e && model.kgco2e !== 0"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_KGCO2E') }}</small>
                  </div>
                  <div
                    v-if="touched.kgco2e && kgco2eInvalid"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INVALID_FORMAT') }}</small>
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
              :disabled="!isValid"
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

// Add/edit dialog for one energy category, a port of
// views/settings/category/category.model.html + ModalAdd/EditCategoryCtrl.
// Legacy parity: title appends "(ID:xx)" (empty on add), all four fields
// are required, kgce/kgco2e are numeric, save is disabled while the form
// is invalid, and ok() dismisses the dialog before the API call (uib-modal
// semantics), so the parent owns the request and the toaster.

const props = defineProps({
  operation: { type: String, required: true }, // 'add' | 'edit'
  category: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// angular.copy(row) equivalent: edits work on a detached copy
const model = reactive(
  props.category
    ? { ...props.category }
    : { name: '', unit_of_measure: '', kgce: '', kgco2e: '' }
);
const touched = reactive({ name: false, unit_of_measure: false, kgce: false, kgco2e: false });

function isNumeric(value) {
  return value !== '' && value !== null && !Number.isNaN(parseFloat(value)) && isFinite(value);
}

const kgceInvalid = computed(() => !isNumeric(model.kgce));
const kgco2eInvalid = computed(() => !isNumeric(model.kgco2e));

const isValid = computed(
  () =>
    model.name.length > 0 &&
    model.unit_of_measure.length > 0 &&
    !kgceInvalid.value &&
    !kgco2eInvalid.value
);

function ok() {
  if (!isValid.value) {
    return;
  }
  emit('save', { ...model });
}

function cancel() {
  emit('cancel');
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
