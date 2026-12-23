<template>
  <!-- Generic add/edit dialog for one microgrid sub-device (battery, pv, pcs,
       evcharger, grid, load, heatpump, generator), a port of the eight nearly
       identical microgrid{type}.model.html files. The field list comes from
       subdevices.js: text inputs, point selects (the microgrid data source
       points), meter selects (all meters) and 0..999999 number inputs, every
       one required in the legacy form. Save is disabled while the legacy
       form_<type>.$invalid would hold. ok() emits the composed row; the parent
       maps {key}_id and performs the API call (uib-modal semantics). -->
  <div
    class="modal myems-modal"
    tabindex="-1"
    role="dialog"
    style="display: block"
    @click.self="cancel"
  >
    <div class="modal-dialog modal-lg">
      <div class="modal-content">
        <div class="inmodal">
          <div class="modal-header">
            <h4 class="modal-title">
              {{ t(operation === 'add' ? config.addKey : config.editKey) }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <form
              class="form-horizontal"
              @submit.prevent
            >
              <div
                v-for="field in config.fields"
                :key="field.key"
                class="form-group"
              >
                <label class="col-sm-3 control-label">
                  {{ t(field.labelKey) }}{{ field.unit || '' }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <template v-if="field.type === 'point' || field.type === 'meter'">
                    <select
                      v-model="model[field.key].id"
                      class="form-control"
                    >
                      <option
                        value=""
                        disabled
                        hidden
                      >
                        {{ t('COMMON.PLACEHOLDER') }}
                      </option>
                      <option
                        v-for="option in field.type === 'point' ? points : meters"
                        :key="option.id"
                        :value="option.id"
                      >
                        {{ option.name }}
                      </option>
                    </select>
                  </template>
                  <template v-else-if="field.type === 'number'">
                    <input
                      v-model="model[field.key]"
                      type="number"
                      min="0"
                      max="999999"
                      class="form-control"
                      @blur="touched[field.key] = true"
                    >
                    <div
                      v-if="touched[field.key] && !numberOk(model[field.key])"
                      class="m-t-xs"
                    >
                      <small
                        v-if="!isFilled(model[field.key])"
                        class="text-danger"
                      >{{ t(field.errKey) }}</small>
                      <small
                        v-else
                        class="text-danger"
                      >{{ t('MICROGRID.INVALID_INPUT_HINT') }}</small>
                    </div>
                  </template>
                  <template v-else>
                    <input
                      v-model="model[field.key]"
                      type="text"
                      class="form-control"
                      @blur="touched[field.key] = true"
                    >
                    <div
                      v-if="touched[field.key] && !isFilled(model[field.key])"
                      class="m-t-xs"
                    >
                      <small class="text-danger">{{ t(field.errKey) }}</small>
                    </div>
                  </template>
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
  operation: { type: String, required: true }, // 'add' | 'edit'
  config: { type: Object, required: true }, // subdevices.js entry
  device: { type: Object, default: null }, // row for edit
  points: { type: Array, default: () => [] }, // microgrid data source points
  meters: { type: Array, default: () => [] } // all meters
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Legacy edit passes the row (point/meter columns arrive as {id, name, uuid}
// objects); add leaves the model undefined and Angular auto-creates the
// nested paths on typing, so the port seeds empty objects/strings per config.
function seedModel() {
  const model = props.device ? { ...props.device } : { name: '' };
  for (const field of props.config.fields) {
    if (field.type === 'point' || field.type === 'meter') {
      model[field.key] = { ...(model[field.key] || {}), id: model[field.key]?.id ?? '' };
    } else if (field.type === 'number') {
      if (model[field.key] === undefined || model[field.key] === null) model[field.key] = '';
    } else if (model[field.key] === undefined) {
      model[field.key] = '';
    }
  }
  return model;
}

const model = reactive(seedModel());

const touched = reactive({});

function isFilled(value) {
  return value !== '' && value !== null && value !== undefined;
}

function numberOk(value) {
  if (!isFilled(value)) return false;
  const num = Number(value);
  return !Number.isNaN(num) && num >= 0 && num <= 999999;
}

// Legacy form_<type>.$invalid: every field required, numbers within min/max.
const canSave = computed(() =>
  props.config.fields.every((field) => {
    if (field.type === 'point' || field.type === 'meter') {
      return Boolean(model[field.key] && model[field.key].id);
    }
    if (field.type === 'number') {
      return numberOk(model[field.key]);
    }
    return isFilled(model[field.key]);
  })
);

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
  background: rgba(0, 0, 0, 0.5);
  overflow-x: hidden;
  overflow-y: auto;
}
</style>
