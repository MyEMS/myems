<template>
  <!-- Add/edit dialog for one virtual meter, a port of
       views/settings/meter/virtualmeter.model.html +
       ModalAdd/EditVirtualMeterCtrl. The left column holds the required
       scalar fields (name / expression / category / cost center); the right
       column lists the expression variables and an inline "add variable" row
       above the list. Variables carry {name, meter_type, meter_id,
       meter_name}; the names are auto-numbered x1..xN via a counter that
       starts at max(existing)+1 while editing. Changing the meter type
       switches the source list and clears the previously selected meter
       (legacy changeMeterType), and category changes refilter the energy
       item options (legacy change_energyitems). Save stays disabled while
       the legacy form is invalid. -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_VIRTUAL_METER' : 'SETTING.EDIT_VIRTUAL_METER') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.VIRTUAL_METER_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.VIRTUAL_METER_DIALOG_DESCRIPTION_MORE')"
            />
            <div class="row">
              <div class="col-sm-4 b-r">
                <form
                  class="form-horizontal"
                  novalidate
                  @submit.prevent
                >
                  <div class="form-group">
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.NAME') }}<span class="text-danger">*</span>
                    </label>
                    <div class="col-sm-7">
                      <input
                        v-model="model.name"
                        type="text"
                        class="form-control"
                        required
                        :placeholder="t('SETTING.INPUT_METER_NAME_PLACEHOLDER')"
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
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.EXPRESSION') }}<span class="text-danger">*</span>
                    </label>
                    <div class="col-sm-7">
                      <textarea
                        v-model="model.equation"
                        rows="2"
                        class="form-control"
                        required
                        :placeholder="t('SETTING.INPUT_EXPRESSION')"
                        @blur="equationDirty = true"
                      />
                      <div
                        v-if="equationDirty && !model.equation"
                        class="m-t-xs"
                      >
                        <small class="text-danger">{{ t('SETTING.INPUT_EXPRESSION') }}</small>
                      </div>
                    </div>
                  </div>
                  <div class="hr-line-dashed" />
                  <div class="form-group">
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.CATEGORY') }}<span class="text-danger">*</span>
                    </label>
                    <div class="col-sm-7">
                      <select
                        v-model.number="model.energy_category_id"
                        class="form-control"
                        required
                        @change="onCategoryChange"
                      >
                        <option
                          :value="null"
                          disabled
                        >
                          {{ t('SETTING.SELECT_CATEGORY') }}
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
                  <div class="hr-line-dashed" />
                  <div class="form-group">
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.ENERGY_ITEM') }} ({{ t('SETTING.OPTIONAL') }})
                    </label>
                    <div class="col-sm-7">
                      <select
                        v-model.number="model.energy_item_id"
                        class="form-control"
                      >
                        <option :value="null">
                          {{ t('SETTING.SELECT_ENERGY_ITEM') }}
                        </option>
                        <option
                          v-for="energyItem in filteredEnergyItems"
                          :key="energyItem.id"
                          :value="energyItem.id"
                        >
                          {{ energyItem.name }}
                        </option>
                      </select>
                    </div>
                  </div>
                  <div class="hr-line-dashed" />
                  <div class="form-group">
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.IS_INPUT_COUNTED') }}
                    </label>
                    <div class="col-sm-7">
                      <div class="checkbox checkbox-success">
                        <input
                          id="chk_virtualmeter_iscounted"
                          v-model="model.is_counted"
                          type="checkbox"
                        >
                        <label for="chk_virtualmeter_iscounted">{{ t('SETTING.IS_INPUT_COUNTED') }}</label>
                      </div>
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.IS_ENABLED') }}
                    </label>
                    <div class="col-sm-7">
                      <div class="checkbox checkbox-success">
                        <input
                          id="chk_virtualmeter_isenabled"
                          v-model="model.is_enabled"
                          type="checkbox"
                        >
                        <label for="chk_virtualmeter_isenabled">{{ t('SETTING.IS_ENABLED') }}</label>
                      </div>
                    </div>
                  </div>
                  <div class="hr-line-dashed" />
                  <div class="form-group">
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.COSTCENTER') }}<span class="text-danger">*</span>
                    </label>
                    <div class="col-sm-7">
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
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
                    </label>
                    <div class="col-sm-7">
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
              <div class="col-sm-8">
                <table class="footable table table-bordered table-hover">
                  <thead>
                    <tr>
                      <th class="text-center">
                        {{ t('SETTING.VARIABLE_NAME') }}
                      </th>
                      <th class="text-center">
                        {{ t('SETTING.METER_TYPE') }}
                      </th>
                      <th class="text-center">
                        {{ t('SETTING.ID') }}
                      </th>
                      <th class="text-center">
                        {{ t('SETTING.METER_NAME') }}
                      </th>
                      <th class="text-center">
                        {{ t('SETTING.ACTION') }}
                      </th>
                    </tr>
                    <tr>
                      <td class="text-center sm">
                        Auto
                      </td>
                      <td class="text-center sm">
                        <select
                          v-model="selectedMeterType"
                          class="form-control input-sm"
                          @change="onMeterTypeChange"
                        >
                          <option
                            value=""
                            disabled
                          >
                            {{ t('COMMON.PLACEHOLDER') }}
                          </option>
                          <option
                            v-for="meterType in meterTypes"
                            :key="meterType.sid"
                            :value="meterType.sid"
                          >
                            {{ t(meterType.name) }}
                          </option>
                        </select>
                      </td>
                      <td class="text-center sm" />
                      <td class="text-center sm">
                        <select
                          v-model.number="selectedMeterId"
                          class="form-control input-sm"
                          :disabled="!selectedMeterType"
                        >
                          <option
                            :value="null"
                            disabled
                          >
                            {{ t('COMMON.PLACEHOLDER') }}
                          </option>
                          <option
                            v-for="meter in currentMeters"
                            :key="meter.id"
                            :value="meter.id"
                          >
                            {{ meter.name }}
                          </option>
                        </select>
                      </td>
                      <td class="text-center sm">
                        <a
                          v-write
                          class="btn btn-primary btn-rounded btn-xs"
                          href="#"
                          @click.prevent="addVariable"
                        >{{ t('SETTING.ADD') }}</a>
                      </td>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="(variable, index) in model.variables"
                      :key="index"
                    >
                      <td class="text-center sm">
                        {{ variable.name }}
                      </td>
                      <td class="text-center sm">
                        {{ t(meterTypeLabel(variable.meter_type)) }}
                      </td>
                      <td class="text-center sm">
                        {{ variable.meter_id }}
                      </td>
                      <td class="text-center sm">
                        {{ variable.meter_name }}
                      </td>
                      <td class="text-center sm">
                        <a
                          v-write
                          class="btn btn-danger btn-rounded btn-xs"
                          href="#"
                          @click.prevent="deleteVariable(index)"
                        >{{ t('SETTING.DELETE') }}</a>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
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
  virtualMeter: { type: Object, default: null },
  categories: { type: Array, default: () => [] },
  costCenters: { type: Array, default: () => [] },
  energyItems: { type: Array, default: () => [] },
  meters: { type: Array, default: () => [] },
  virtualMeters: { type: Array, default: () => [] },
  offlineMeters: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const meterTypes = [
  { sid: 'meter', name: 'SETTING.METER' },
  { sid: 'virtual_meter', name: 'SETTING.VIRTUAL_METER' },
  { sid: 'offline_meter', name: 'SETTING.OFFLINE_METER' }
];

const meterTypeMap = {
  meter: 'SETTING.METER',
  virtual_meter: 'SETTING.VIRTUAL_METER',
  offline_meter: 'SETTING.OFFLINE_METER'
};

// Copy the variables so add/delete in the dialog never mutates the list row
// before the request succeeds (legacy passed angular.copy into the modal).
const model = reactive({
  id: props.virtualMeter ? props.virtualMeter.id : undefined,
  name: props.virtualMeter ? props.virtualMeter.name : '',
  equation:
    props.virtualMeter && props.virtualMeter.expression && props.virtualMeter.expression.equation
      ? props.virtualMeter.expression.equation
      : '',
  energy_category_id:
    props.virtualMeter && props.virtualMeter.energy_category
      ? props.virtualMeter.energy_category.id
      : null,
  energy_item_id:
    props.virtualMeter && props.virtualMeter.energy_item
      ? props.virtualMeter.energy_item.id
      : null,
  is_counted: props.virtualMeter ? props.virtualMeter.is_counted : false,
  is_enabled: props.virtualMeter ? props.virtualMeter.is_enabled : true,
  cost_center_id:
    props.virtualMeter && props.virtualMeter.cost_center
      ? props.virtualMeter.cost_center.id
      : null,
  description: props.virtualMeter ? props.virtualMeter.description : '',
  variables:
    props.virtualMeter &&
    props.virtualMeter.expression &&
    Array.isArray(props.virtualMeter.expression.variables)
      ? props.virtualMeter.expression.variables.map((variable) => ({ ...variable }))
      : []
});

const nameDirty = ref(false);
const equationDirty = ref(false);

const selectedMeterType = ref('');
const selectedMeterId = ref(null);

// legacy counter: first free xN, starting at max(existing xN)+1 while editing
const counter = ref(1);

// legacy change_energyitems: filter by category and clear the selected item
// only when the category actually changes (first selection keeps the row).
const filteredEnergyItems = ref([]);
let lastCategoryId = null;

function changeEnergyItems(categoryId) {
  filteredEnergyItems.value = props.energyItems.filter(
    (energyItem) => energyItem.energy_category && energyItem.energy_category.id === categoryId
  );
  if (lastCategoryId === null) {
    lastCategoryId = categoryId;
  } else if (lastCategoryId !== categoryId) {
    lastCategoryId = categoryId;
    model.energy_item_id = null;
  }
}

function onCategoryChange(event) {
  const value = event.target.value === '' ? null : Number(event.target.value);
  changeEnergyItems(value);
}

const currentMeters = computed(() => {
  if (selectedMeterType.value === 'meter') {
    return props.meters;
  }
  if (selectedMeterType.value === 'virtual_meter') {
    return props.virtualMeters;
  }
  if (selectedMeterType.value === 'offline_meter') {
    return props.offlineMeters;
  }
  return [];
});

let lastMeterType = null;

// legacy changeMeterType: switch the source list and clear the selection only
// when the type actually changes.
function onMeterTypeChange() {
  if (lastMeterType === null) {
    lastMeterType = selectedMeterType.value;
  } else if (lastMeterType !== selectedMeterType.value) {
    lastMeterType = selectedMeterType.value;
    selectedMeterId.value = null;
  }
}

function meterTypeLabel(meterType) {
  return meterTypeMap[meterType] || '';
}

// legacy add(): prepend the variable when the list already has rows, append
// otherwise, then bump the counter and reset the meter selection.
function addVariable() {
  const meter = currentMeters.value.find((item) => item.id === selectedMeterId.value);
  if (!selectedMeterType.value || !meter) {
    return;
  }
  const variable = {
    name: 'x' + counter.value,
    meter_type: selectedMeterType.value,
    meter_id: meter.id,
    meter_name: meter.name
  };
  if (model.variables.length > 0) {
    model.variables.unshift(variable);
  } else {
    model.variables.push(variable);
  }
  counter.value += 1;
  selectedMeterId.value = null;
}

function deleteVariable(index) {
  model.variables.splice(index, 1);
}

const canSave = computed(
  () =>
    Boolean(model.name) &&
    Boolean(model.equation) &&
    model.energy_category_id !== null &&
    model.cost_center_id !== null
);

function ok() {
  const payload = {
    name: model.name,
    energy_category_id: model.energy_category_id,
    is_counted: model.is_counted,
    is_enabled: model.is_enabled,
    cost_center_id: model.cost_center_id,
    description: model.description,
    expression: {
      equation: model.equation,
      variables: model.variables
    }
  };
  if (model.id !== null && model.id !== undefined) {
    payload.id = model.id;
  }
  // The API rejects a present-but-invalid id, so the optional energy item is
  // omitted entirely when cleared (the legacy code used undefined for the same).
  if (model.energy_item_id !== null && model.energy_item_id !== undefined) {
    payload.energy_item_id = model.energy_item_id;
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
  // legacy ModalEditVirtualMeterCtrl: counter = max(xN)+1 and refilter items
  if (model.variables.length > 0) {
    const indexes = model.variables
      .map((variable) => parseInt(String(variable.name).substr(1), 10))
      .filter((index) => !Number.isNaN(index));
    counter.value = indexes.length > 0 ? Math.max(...indexes) + 1 : 1;
  }
  if (props.operation === 'edit' && model.energy_category_id !== null) {
    changeEnergyItems(model.energy_category_id);
  }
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
