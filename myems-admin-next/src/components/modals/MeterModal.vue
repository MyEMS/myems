<template>
  <!-- Add/edit dialog for one meter, a port of
       views/settings/meter/meter.model.html + ModalAdd/EditMeterCtrl.
       name / category / hourly limits / cost center are required; the
       energy item and master meter are optional. Category changes refilter
       the energy item options and drop a previously selected item (legacy
       change_energyitems). Save stays disabled while the legacy form is
       invalid, including hourly_low_limit >= hourly_high_limit.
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
              {{ t(operation === 'add' ? 'SETTING.ADD_METER' : 'SETTING.EDIT_METER') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.METER_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.METER_DIALOG_DESCRIPTION_MORE')"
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
                <label class="col-sm-4 control-label">
                  {{ t('SETTING.CATEGORY') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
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
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('SETTING.ENERGY_ITEM') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-8">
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
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('SETTING.IS_INPUT_COUNTED') }}
                </label>
                <div class="col-sm-8">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_meter_iscounted"
                      v-model="model.is_counted"
                      type="checkbox"
                    >
                    <label for="chk_meter_iscounted">{{ t('SETTING.IS_INPUT_COUNTED') }}</label>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('SETTING.IS_ENABLED') }}
                </label>
                <div class="col-sm-8">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_meter_isenabled"
                      v-model="model.is_enabled"
                      type="checkbox"
                    >
                    <label for="chk_meter_isenabled">{{ t('SETTING.IS_ENABLED') }}</label>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('METER.HOURLY_LOW_LIMIT') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.hourly_low_limit"
                    type="number"
                    class="form-control"
                    required
                    min="0"
                    max="999999"
                    :placeholder="t('METER.INPUT_HOURLY_LOW_LIMIT')"
                    @blur="lowDirty = true"
                  >
                  <div
                    v-if="lowDirty"
                    class="m-t-xs"
                  >
                    <small
                      v-if="lowNumber === null"
                      class="text-danger"
                    >{{ t('METER.INPUT_HOURLY_LOW_LIMIT') }}</small>
                    <small
                      v-if="lowOutOfRange"
                      class="text-danger"
                    >{{ t('METER.INVALID_INPUT_HINT') }}</small>
                    <small
                      v-if="invalidRange"
                      class="text-danger"
                    >{{ t('METER.INVALID_RANGE_HINT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('METER.HOURLY_HIGH_LIMIT') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.hourly_high_limit"
                    type="number"
                    class="form-control"
                    required
                    min="0"
                    max="999999"
                    :placeholder="t('METER.INPUT_HOURLY_HIGH_LIMIT')"
                    @blur="highDirty = true"
                  >
                  <div
                    v-if="highDirty"
                    class="m-t-xs"
                  >
                    <small
                      v-if="highNumber === null"
                      class="text-danger"
                    >{{ t('METER.INPUT_HOURLY_HIGH_LIMIT') }}</small>
                    <small
                      v-if="highOutOfRange"
                      class="text-danger"
                    >{{ t('METER.INVALID_INPUT_HINT') }}</small>
                    <small
                      v-if="invalidRange"
                      class="text-danger"
                    >{{ t('METER.INVALID_RANGE_HINT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('SETTING.COSTCENTER') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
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
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('METER.MASTER_METER') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-8">
                  <select
                    v-model.number="model.master_meter_id"
                    class="form-control"
                  >
                    <option :value="null">
                      {{ t('METER.SELECT_MASTER_METER') }}
                    </option>
                    <option
                      v-for="parentMeter in selectableParentMeters"
                      :key="parentMeter.id"
                      :value="parentMeter.id"
                    >
                      {{ parentMeter.name }}
                    </option>
                  </select>
                </div>
              </div>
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
  meter: { type: Object, default: null },
  categories: { type: Array, default: () => [] },
  costCenters: { type: Array, default: () => [] },
  energyItems: { type: Array, default: () => [] },
  parentMeters: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Flat ids mirror what the API expects; the parent posts the payload as-is.
const model = reactive({
  id: props.meter ? props.meter.id : undefined,
  name: props.meter ? props.meter.name : '',
  energy_category_id: props.meter && props.meter.energy_category ? props.meter.energy_category.id : null,
  energy_item_id: props.meter && props.meter.energy_item ? props.meter.energy_item.id : null,
  is_counted: props.meter ? props.meter.is_counted : false,
  is_enabled: props.meter ? props.meter.is_enabled : true,
  hourly_low_limit: props.meter ? props.meter.hourly_low_limit : '',
  hourly_high_limit: props.meter ? props.meter.hourly_high_limit : '',
  cost_center_id: props.meter && props.meter.cost_center ? props.meter.cost_center.id : null,
  master_meter_id: props.meter && props.meter.master_meter ? props.meter.master_meter.id : null,
  description: props.meter ? props.meter.description : ''
});

const nameDirty = ref(false);
const lowDirty = ref(false);
const highDirty = ref(false);

const selectableParentMeters = computed(() =>
  props.parentMeters.filter((parentMeter) => !props.meter || parentMeter.id !== props.meter.id)
);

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

function toNumber(value) {
  if (value === '' || value === null || value === undefined) {
    return null;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

const lowNumber = computed(() => toNumber(model.hourly_low_limit));
const highNumber = computed(() => toNumber(model.hourly_high_limit));
const lowOutOfRange = computed(
  () => lowNumber.value !== null && (lowNumber.value < 0 || lowNumber.value > 999999)
);
const highOutOfRange = computed(
  () => highNumber.value !== null && (highNumber.value < 0 || highNumber.value > 999999)
);
const invalidRange = computed(
  () =>
    lowNumber.value !== null &&
    highNumber.value !== null &&
    lowNumber.value >= highNumber.value
);

const canSave = computed(
  () =>
    Boolean(model.name) &&
    model.energy_category_id !== null &&
    model.cost_center_id !== null &&
    lowNumber.value !== null &&
    highNumber.value !== null &&
    !lowOutOfRange.value &&
    !highOutOfRange.value &&
    !invalidRange.value
);

function ok() {
  const payload = {
    name: model.name,
    energy_category_id: model.energy_category_id,
    is_counted: model.is_counted,
    is_enabled: model.is_enabled,
    hourly_low_limit: lowNumber.value,
    hourly_high_limit: highNumber.value,
    cost_center_id: model.cost_center_id,
    description: model.description
  };
  if (model.id !== null && model.id !== undefined) {
    payload.id = model.id;
  }
  // The API rejects a present-but-invalid id, so optional ids are omitted
  // entirely when cleared (the legacy code used undefined for the same).
  if (model.energy_item_id !== null && model.energy_item_id !== undefined) {
    payload.energy_item_id = model.energy_item_id;
  }
  if (model.master_meter_id !== null && model.master_meter_id !== undefined) {
    payload.master_meter_id = model.master_meter_id;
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
  // legacy ModalEditMeterCtrl calls change_energyitems with the row category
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
