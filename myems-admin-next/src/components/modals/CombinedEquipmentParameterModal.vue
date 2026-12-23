<template>
  <!-- Add/edit dialog for one combined equipment parameter, a port of
       views/settings/combinedequipment/combinedequipmentparameter.model.html +
       ModalAdd/EditCombinedEquipmentParameterCtrl. It mirrors the equipment
       parameter dialog; only the i18n namespace changes (COMBINED_EQUIPMENT.*
       instead of EQUIPMENT.*). The parameter type defaults to "constant" on
       add and is locked while editing. Only the block matching the selected
       type is shown; the Save button follows the legacy ng-disabled
       expression: constant needs name + constant, point needs name + point,
       fraction needs name + numerator meter + denominator meter. -->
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
              {{ t(operation === 'add' ? 'COMBINED_EQUIPMENT.ADD_PARAMETER' : 'COMBINED_EQUIPMENT.EDIT_PARAMETER') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.PARAMETER_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.PARAMETER_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              novalidate
              @submit.prevent
            >
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('COMBINED_EQUIPMENT.PARAMETER_NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('COMBINED_EQUIPMENT.INPUT_PARAMETER_NAME')"
                    @blur="nameDirty = true"
                  >
                  <div
                    v-if="nameDirty && !model.name"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('COMBINED_EQUIPMENT.INPUT_PARAMETER_NAME') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('COMBINED_EQUIPMENT.PARAMETER_TYPE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <select
                    v-model="model.parameter_type"
                    class="form-control m-b"
                    :disabled="operation === 'edit'"
                  >
                    <option value="constant">
                      {{ t('COMBINED_EQUIPMENT.CONSTANT') }}
                    </option>
                    <option value="point">
                      {{ t('COMBINED_EQUIPMENT.POINT') }}
                    </option>
                    <option value="fraction">
                      {{ t('COMBINED_EQUIPMENT.FRACTION') }}
                    </option>
                  </select>
                </div>
              </div>
              <template v-if="model.parameter_type === 'constant'">
                <div class="hr-line-dashed" />
                <div class="form-group">
                  <label class="col-sm-4 control-label">
                    {{ t('COMBINED_EQUIPMENT.CONSTANT') }}<span class="text-danger">*</span>
                  </label>
                  <div class="col-sm-8">
                    <input
                      v-model="model.constant"
                      type="text"
                      class="form-control"
                      :placeholder="t('COMBINED_EQUIPMENT.INPUT_CONSTANT')"
                    >
                  </div>
                </div>
              </template>
              <template v-if="model.parameter_type === 'point'">
                <div class="hr-line-dashed" />
                <div class="form-group">
                  <label class="col-sm-4 control-label">
                    {{ t('COMBINED_EQUIPMENT.POINT') }}<span class="text-danger">*</span>
                  </label>
                  <div class="col-sm-8">
                    <select
                      v-model.number="model.point_id"
                      class="form-control"
                    >
                      <option :value="null">
                        {{ t('COMMON.PLACEHOLDER') }}
                      </option>
                      <option
                        v-for="point in points"
                        :key="point.id"
                        :value="point.id"
                      >
                        {{ point.name }}
                      </option>
                    </select>
                  </div>
                </div>
              </template>
              <template v-if="model.parameter_type === 'fraction'">
                <div class="hr-line-dashed" />
                <div class="form-group">
                  <label class="col-sm-4 control-label">
                    {{ t('COMBINED_EQUIPMENT.PARAMETER_NUMERATOR_METER') }}<span class="text-danger">*</span>
                  </label>
                  <div class="col-sm-8">
                    <select
                      v-model="model.numerator_meter_uuid"
                      class="form-control"
                    >
                      <option :value="null">
                        {{ t('COMMON.PLACEHOLDER') }}
                      </option>
                      <option
                        v-for="meter in mergedMeters"
                        :key="meter.uuid"
                        :value="meter.uuid"
                      >
                        {{ meter.name }}
                      </option>
                    </select>
                  </div>
                </div>
                <div class="hr-line-dashed" />
                <div class="form-group">
                  <label class="col-sm-4 control-label">
                    {{ t('COMBINED_EQUIPMENT.PARAMETER_DENOMINATOR_METER') }}<span class="text-danger">*</span>
                  </label>
                  <div class="col-sm-8">
                    <select
                      v-model="model.denominator_meter_uuid"
                      class="form-control"
                    >
                      <option :value="null">
                        {{ t('COMMON.PLACEHOLDER') }}
                      </option>
                      <option
                        v-for="meter in mergedMeters"
                        :key="meter.uuid"
                        :value="meter.uuid"
                      >
                        {{ meter.name }}
                      </option>
                    </select>
                  </div>
                </div>
              </template>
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
  combinedEquipmentParameter: { type: Object, default: null },
  // point options: GET /combinedequipments/{id}/datasourcepoints merged with
  // the bound parameters' own points when editing (see BindParameterTab)
  points: { type: Array, default: () => [] },
  // [{uuid, name: 'meter/<name>' | 'offlinemeter/<name>' | 'virtualmeter/<name>'}]
  mergedMeters: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const model = reactive({
  id: props.combinedEquipmentParameter ? props.combinedEquipmentParameter.id : undefined,
  name: props.combinedEquipmentParameter ? props.combinedEquipmentParameter.name : '',
  parameter_type: props.combinedEquipmentParameter
    ? props.combinedEquipmentParameter.parameter_type
    : 'constant',
  constant: props.combinedEquipmentParameter
    ? props.combinedEquipmentParameter.constant
    : '',
  point_id:
    props.combinedEquipmentParameter && props.combinedEquipmentParameter.point
      ? props.combinedEquipmentParameter.point.id
      : null,
  numerator_meter_uuid:
    props.combinedEquipmentParameter && props.combinedEquipmentParameter.numerator_meter
      ? props.combinedEquipmentParameter.numerator_meter.uuid
      : null,
  denominator_meter_uuid:
    props.combinedEquipmentParameter && props.combinedEquipmentParameter.denominator_meter
      ? props.combinedEquipmentParameter.denominator_meter.uuid
      : null
});

const nameDirty = ref(false);

const canSave = computed(() => {
  if (!model.name) {
    return false;
  }
  if (model.parameter_type === 'constant') {
    return Boolean(model.constant);
  }
  if (model.parameter_type === 'point') {
    return model.point_id !== null;
  }
  return model.numerator_meter_uuid !== null && model.denominator_meter_uuid !== null;
});

function ok() {
  const payload = {
    name: model.name,
    parameter_type: model.parameter_type
  };
  if (model.parameter_type === 'constant') {
    payload.constant = model.constant;
  } else if (model.parameter_type === 'point') {
    payload.point_id = model.point_id;
  } else {
    payload.numerator_meter_uuid = model.numerator_meter_uuid;
    payload.denominator_meter_uuid = model.denominator_meter_uuid;
  }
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
