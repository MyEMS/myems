<template>
  <!-- Add/edit dialog for one emission factor, a port of
       views/settings/emissionfactor/emissionfactor.model.html +
       ModalAdd/EditEmissionFactorCtrl. Same layout as TariffModal but without
       the tariff type / peak type columns: the numeric column is "factor"
       (step 0.000001) and the validity labels are the shared VALID_FROM /
       VALID_THROUGH. Save is disabled until name/category/unit are set and at
       least one period exists (legacy ng-disabled). ok() runs the legacy
       validation chain then emits the composed row; the parent closes the
       dialog and performs the API call (uib-modal semantics). -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_EMISSION_FACTOR' : 'SETTING.EDIT_EMISSION_FACTOR') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.EMISSION_FACTOR_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.EMISSION_FACTOR_DIALOG_DESCRIPTION_MORE')"
            />
            <div class="row">
              <div class="col-sm-4 b-r">
                <form
                  class="form-horizontal"
                  @submit.prevent
                >
                  <div class="form-group">
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.EMISSION_FACTOR_NAME') }}<span class="text-danger">*</span>
                    </label>
                    <div class="col-sm-7">
                      <input
                        v-model="model.name"
                        type="text"
                        class="form-control"
                        required
                        :placeholder="t('SETTING.INPUT_EMISSION_FACTOR_NAME_PLACEHOLDER')"
                      >
                    </div>
                  </div>
                  <div class="hr-line-dashed" />
                  <div class="form-group">
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.CATEGORY') }}<span class="text-danger">*</span>
                    </label>
                    <div class="col-sm-7">
                      <select
                        v-model="energyCategoryId"
                        class="form-control"
                        required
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
                      {{ t('SETTING.UNIT') }}<span class="text-danger">*</span>
                    </label>
                    <div class="col-sm-7">
                      <input
                        v-model="model.unit_of_factor"
                        type="text"
                        class="form-control"
                        required
                        :placeholder="t('SETTING.INPUT_UNIT')"
                      >
                    </div>
                  </div>
                  <div class="hr-line-dashed" />
                  <div class="form-group">
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.VALID_FROM') }}<span class="text-danger">*</span>
                    </label>
                    <div class="col-sm-7">
                      <input
                        v-model="model.valid_from"
                        type="datetime-local"
                        step="1"
                        class="form-control"
                        required
                      >
                    </div>
                  </div>
                  <div class="hr-line-dashed" />
                  <div class="form-group">
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.VALID_THROUGH') }}<span class="text-danger">*</span>
                    </label>
                    <div class="col-sm-7">
                      <input
                        v-model="model.valid_through"
                        type="datetime-local"
                        step="1"
                        class="form-control"
                        required
                      >
                    </div>
                  </div>
                  <div
                    v-if="validityError.show"
                    class="alert alert-danger"
                    role="alert"
                  >
                    {{ validityError.message }}
                  </div>
                </form>
              </div>
              <div class="col-sm-8">
                <TimeOfDayTable
                  ref="touTable"
                  :rows="timeofuse"
                  numeric-key="factor"
                  numeric-step="0.000001"
                  :numeric-label="t('SETTING.FACTOR')"
                  @add="onAddPeriod"
                  @remove="onDeletePeriod"
                />
                <div
                  v-if="error.show"
                  class="alert alert-danger"
                  role="alert"
                >
                  {{ error.message }}
                </div>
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
import TimeOfDayTable from '@/components/TimeOfDayTable.vue';
import { isEndTimeBeforeStartTime, checkTimeOverlap, checkFullDayCoverage } from '@/utils/timeofday';

const props = defineProps({
  operation: { type: String, required: true }, // 'add' | 'edit'
  emissionFactor: { type: Object, default: null },
  categories: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const touTable = ref(null);

// Legacy defaults: valid_from = now, valid_through = 31 Dec this year 23:59:59.
const model = reactive(
  props.emissionFactor
    ? {
        ...props.emissionFactor,
        valid_from: toInputValue(props.emissionFactor.valid_from),
        valid_through: toInputValue(props.emissionFactor.valid_through)
      }
    : {
        name: '',
        unit_of_factor: '',
        valid_from: nowInputValue(),
        valid_through: endOfYearInputValue()
      }
);

const energyCategoryId = ref(
  props.emissionFactor && props.emissionFactor.energy_category
    ? props.emissionFactor.energy_category.id
    : null
);
// Edit seeds the period list from the row (legacy $scope.timeofuse); operate
// on a copy so cancelling does not mutate the list row.
const timeofuse = reactive(
  props.emissionFactor && props.emissionFactor.timeofuse ? [...props.emissionFactor.timeofuse] : []
);

const error = reactive({ show: false, message: '' });
const validityError = reactive({ show: false, message: '' });

const canSave = computed(
  () => !!model.name && !!energyCategoryId.value && !!model.unit_of_factor && timeofuse.length > 0
);

// Legacy add(): only the end<=start guard is checked while appending (unlike
// the tariff modal, overlap is validated on save), then the new period is
// prepended when the list is non-empty and the template row resets.
function onAddPeriod(row) {
  if (isEndTimeBeforeStartTime(row.start_time_of_day, row.end_time_of_day)) {
    error.show = true;
    error.message = t('SETTING.END_TIME_SHOULD_BE_AFTER_START_TIME');
    return;
  }
  error.show = false;
  error.message = '';
  if (timeofuse.length > 0) {
    timeofuse.unshift(row);
  } else {
    timeofuse.push(row);
  }
  if (touTable.value) {
    touTable.value.reset();
  }
}

function onDeletePeriod(index) {
  timeofuse.splice(index, 1);
}

// Legacy ok(): end-time guard per row, overlap, full day coverage, validity.
function ok() {
  for (let i = 0; i < timeofuse.length; i += 1) {
    const item = timeofuse[i];
    if (isEndTimeBeforeStartTime(item.start_time_of_day, item.end_time_of_day)) {
      error.show = true;
      error.message = t('SETTING.END_TIME_SHOULD_BE_AFTER_START_TIME');
      return;
    }
  }
  if (timeofuse.length > 0) {
    if (checkTimeOverlap(timeofuse)) {
      error.show = true;
      error.message = t('SETTING.EMISSION_FACTOR_TIME_PERIODS_OVERLAP');
      return;
    }
    if (!checkFullDayCoverage(timeofuse)) {
      error.show = true;
      error.message = t('SETTING.EMISSION_FACTOR_NOT_FULL_DAY_COVERAGE');
      return;
    }
  }
  if (model.valid_from && model.valid_through) {
    if (new Date(model.valid_through).getTime() <= new Date(model.valid_from).getTime()) {
      validityError.show = true;
      validityError.message = t('SETTING.VALID_THROUGH_TIME_SHOULD_BE_AFTER_VALID_FROM_TIME');
      return;
    }
  }
  error.show = false;
  error.message = '';
  validityError.show = false;
  validityError.message = '';

  const emissionFactor = { ...model };
  emissionFactor.energy_category = { id: energyCategoryId.value };
  emissionFactor.timeofuse = timeofuse.map((row) => ({ ...row }));
  emissionFactor.valid_from = toSubmitValue(model.valid_from);
  emissionFactor.valid_through = toSubmitValue(model.valid_through);
  emit('save', emissionFactor);
}

function cancel() {
  emit('cancel');
}

// datetime-local needs "YYYY-MM-DDTHH:mm:ss" (space-separated DB values and
// trailing fractional seconds are normalised away).
function toInputValue(value) {
  if (!value) {
    return '';
  }
  return String(value).replace(' ', 'T').slice(0, 19);
}

// legacy moment(...).format().slice(0, 19)
function toSubmitValue(value) {
  return String(value || '').slice(0, 19);
}

function pad(value) {
  return String(value).padStart(2, '0');
}

function nowInputValue() {
  const d = new Date();
  return (
    d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
    'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
  );
}

function endOfYearInputValue() {
  const d = new Date(new Date().getFullYear(), 11, 31, 23, 59, 59);
  return (
    d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
    'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
  );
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
