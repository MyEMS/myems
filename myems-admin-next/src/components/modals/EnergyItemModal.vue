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
              {{ t(operation === 'add' ? 'SETTING.ADD_ENERGY_ITEM' : 'SETTING.EDIT_ENERGY_ITEM') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <div class="alert alert-info">
              <p>{{ t('SETTING.ENERGY_ITEM_DIALOG_DESCRIPTION') }}</p>
            </div>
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
                    :placeholder="t('SETTING.INPUT_ENERGY_ITEM_NAME_PLACEHOLDER')"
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
                  {{ t('SETTING.CATEGORY') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <!-- legacy ui-select (bootstrap theme, searchable); a native
                     select keeps the same contract: value = category id -->
                  <select
                    v-model="model.energy_category_id"
                    class="form-control"
                    @blur="touched.energy_category_id = true"
                  >
                    <option
                      :value="null"
                      disabled
                      hidden
                    >
                      {{ t('COMMON.PLACEHOLDER') }}
                    </option>
                    <option
                      v-for="category in categories"
                      :key="category.id"
                      :value="category.id"
                    >
                      {{ category.name }}
                    </option>
                  </select>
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

// Add/edit dialog for one energy item, a port of
// views/settings/category/energyitem.model.html + ModalAdd/EditEnergyItemCtrl.
// Legacy parity: the dialog description is not collapsible, the category
// select is required, and on edit energy_category_id is derived from the
// embedded energy_category object (ModalEditEnergyItemCtrl L191-L195).

const props = defineProps({
  operation: { type: String, required: true }, // 'add' | 'edit'
  energyItem: { type: Object, default: null },
  categories: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// angular.copy(row) equivalent, with the legacy id derivation
const model = reactive(
  props.energyItem
    ? {
        ...props.energyItem,
        energy_category_id:
          props.energyItem.energy_category != null
            ? props.energyItem.energy_category.id
            : undefined
      }
    : { name: '', energy_category_id: null }
);
const touched = reactive({ name: false, energy_category_id: false });

const isValid = computed(
  () => model.name.length > 0 && model.energy_category_id != null && model.energy_category_id !== undefined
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
