<template>
  <!-- Generic add/edit dialog for one photovoltaic power station sub-device
       (grid, load, invertor), a port of the three nearly identical
       photovoltaicpowerstation{type}.model.html files. Unlike the microgrid
       sub-device dialog the legacy rows use col-sm-5/7 and most point selects
       are optional (label suffix "(SETTING.OPTIONAL)", allow-clear); only the
       required fields gate the save button (form_...$invalid). Number inputs
       are required without min/max (unlike the microgrid 0..999999 range), and
       the legacy error blocks only carry a required branch, so an invalid
       number shows no hint but keeps save disabled. The field list comes from
       subdevices.js; ok() emits the composed row and the parent maps {key}_id
       (uib-modal semantics). -->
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
                <label class="col-sm-5 control-label">
                  <template v-if="field.optional">
                    {{ t(field.labelKey) }}{{ field.unit || '' }} ({{ t('SETTING.OPTIONAL') }})
                  </template>
                  <template v-else>
                    {{ t(field.labelKey) }}{{ field.unit || '' }}<span class="text-danger">*</span>
                  </template>
                </label>
                <div class="col-sm-7">
                  <template v-if="field.type === 'point' || field.type === 'meter'">
                    <select
                      v-model="model[field.key].id"
                      class="form-control"
                    >
                      <option
                        v-if="field.optional"
                        value=""
                      >
                        {{ t('COMMON.PLACEHOLDER') }}
                      </option>
                      <option
                        v-if="!field.optional"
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
  points: { type: Array, default: () => [] }, // station data source points
  meters: { type: Array, default: () => [] } // all meters
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Legacy edit passes the row (point/meter columns arrive as {id, name, uuid}
// objects); add leaves the model undefined and Angular auto-creates the nested
// paths on typing, so the port seeds empty objects/strings per config.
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

// Legacy form_<type>.$invalid: required fields only; optional (allow-clear)
// selects never gate save, numbers have no range.
const canSave = computed(() =>
  props.config.fields.every((field) => {
    if (field.optional) {
      return true;
    }
    if (field.type === 'point' || field.type === 'meter') {
      return Boolean(model[field.key] && model[field.key].id);
    }
    if (field.type === 'number') {
      return isFilled(model[field.key]) && !Number.isNaN(Number(model[field.key]));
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
