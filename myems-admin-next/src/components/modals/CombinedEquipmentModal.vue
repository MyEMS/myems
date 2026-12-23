<template>
  <!-- Add/edit dialog for one combined equipment, a port of
       views/settings/combinedequipment/combinedequipment.model.html +
       ModalAdd/EditCombinedEquipmentCtrl.
       name / cost center / efficiency indicator are required; the three
       checkboxes default to is_input_counted=false, is_output_counted=false,
       is_enabled=true on add. The SVG select is optional and can be cleared;
       camera_url is a five-row textarea; description is optional.
       Save stays disabled while the legacy form is invalid.
       NOTE: the legacy qrcode block (angular-qrcode) is not migrated because
       this project may not add npm dependencies; it only rendered when the
       row carried a qrcode value, which the current API does not return. -->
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
              {{ t(operation === 'add' ? 'COMBINED_EQUIPMENT.ADD_COMBINED_EQUIPMENT' : 'COMBINED_EQUIPMENT.EDIT_COMBINED_EQUIPMENT') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.COMBINED_EQUIPMENT_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.COMBINED_EQUIPMENT_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              novalidate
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
                    required
                    :placeholder="t('SETTING.INPUT_COMBINED_EQUIPMENT_NAME_PLACEHOLDER')"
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
                <label class="col-sm-3 control-label">{{ t('SETTING.IS_INPUT_COUNTED') }}</label>
                <div class="col-sm-9">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_combinedequipment_iscounted"
                      v-model="model.is_input_counted"
                      type="checkbox"
                    >
                    <label for="chk_combinedequipment_iscounted">{{ t('SETTING.IS_INPUT_COUNTED') }}</label>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('SETTING.IS_OUTPUT_COUNTED') }}</label>
                <div class="col-sm-9">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_combinedequipment_isoutputcounted"
                      v-model="model.is_output_counted"
                      type="checkbox"
                    >
                    <label for="chk_combinedequipment_isoutputcounted">{{ t('SETTING.IS_OUTPUT_COUNTED') }}</label>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('SETTING.IS_ENABLED') }}</label>
                <div class="col-sm-9">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_combinedequipment_isenabled"
                      v-model="model.is_enabled"
                      type="checkbox"
                    >
                    <label for="chk_combinedequipment_isenabled">{{ t('SETTING.IS_ENABLED') }}</label>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('COMBINED_EQUIPMENT.COST_CENTER') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <select
                    v-model.number="model.cost_center_id"
                    class="form-control"
                    required
                  >
                    <option
                      :value="null"
                      disabled
                    >
                      {{ t('SETTING.SELECT_COSTCENTER') }}
                    </option>
                    <option
                      v-for="costCenter in costCenters"
                      :key="costCenter.id"
                      :value="costCenter.id"
                    >
                      {{ costCenter.name }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('COMBINED_EQUIPMENT.EFFICIENCY_INDICATOR') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.efficiency_indicator"
                    type="number"
                    step="0.000001"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_EFFICIENCY_INDICATOR')"
                    @blur="efficiencyDirty = true"
                  >
                  <div
                    v-if="efficiencyDirty && efficiencyNumber === null"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_EFFICIENCY_INDICATOR') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('COMBINED_EQUIPMENT.SVG') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
                  <select
                    v-model.number="model.svg_id"
                    class="form-control"
                  >
                    <option :value="null">
                      {{ t('SETTING.SELECT_SVG') }}
                    </option>
                    <option
                      v-for="svg in svgs"
                      :key="svg.id"
                      :value="svg.id"
                    >
                      {{ svg.name }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('COMBINED_EQUIPMENT.CAMERA_URL') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
                  <textarea
                    v-model="model.camera_url"
                    rows="5"
                    cols="50"
                    class="form-control"
                    :placeholder="t('EQUIPMENT.INPUT_CAMERA_URL')"
                  />
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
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
  combinedEquipment: { type: Object, default: null },
  costCenters: { type: Array, default: () => [] },
  svgs: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Flat ids mirror what the API expects; the parent posts the payload as-is
// (the legacy controller mapped cost_center.id / svg.id back onto the body).
const model = reactive({
  id: props.combinedEquipment ? props.combinedEquipment.id : undefined,
  name: props.combinedEquipment ? props.combinedEquipment.name : '',
  is_input_counted: props.combinedEquipment
    ? props.combinedEquipment.is_input_counted
    : false,
  is_output_counted: props.combinedEquipment
    ? props.combinedEquipment.is_output_counted
    : false,
  is_enabled: props.combinedEquipment ? props.combinedEquipment.is_enabled : true,
  cost_center_id:
    props.combinedEquipment && props.combinedEquipment.cost_center
      ? props.combinedEquipment.cost_center.id
      : null,
  efficiency_indicator: props.combinedEquipment
    ? props.combinedEquipment.efficiency_indicator
    : 0.0,
  svg_id: props.combinedEquipment && props.combinedEquipment.svg ? props.combinedEquipment.svg.id : null,
  camera_url: props.combinedEquipment ? props.combinedEquipment.camera_url : '',
  description: props.combinedEquipment ? props.combinedEquipment.description : ''
});

const nameDirty = ref(false);
const efficiencyDirty = ref(false);

function toNumber(value) {
  if (value === '' || value === null || value === undefined) {
    return null;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

const efficiencyNumber = computed(() => toNumber(model.efficiency_indicator));

const canSave = computed(
  () =>
    Boolean(model.name) &&
    model.cost_center_id !== null &&
    efficiencyNumber.value !== null
);

function ok() {
  const payload = {
    name: model.name,
    is_input_counted: model.is_input_counted,
    is_output_counted: model.is_output_counted,
    is_enabled: model.is_enabled,
    cost_center_id: model.cost_center_id,
    efficiency_indicator: efficiencyNumber.value,
    camera_url: model.camera_url,
    description: model.description
  };
  if (model.id !== null && model.id !== undefined) {
    payload.id = model.id;
  }
  // The API clears svg_id when the key is absent; omit it on purpose when
  // the select was cleared (legacy sent svg_id only when svg.id existed).
  if (model.svg_id !== null && model.svg_id !== undefined) {
    payload.svg_id = model.svg_id;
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
