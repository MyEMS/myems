<template>
  <!-- Add/edit dialog for one tariff, a port of
       views/settings/tariff/tariff.model.html + ModalAdd/EditTariffCtrl.
       Left column: name / energy category / (fixed) tariff type / unit of
       price / validity. Right column: the time-of-use dynamic table. Save is
       disabled until type is timeofuse and name/category/unit are set and at
       least one period exists (legacy ng-disabled). ok() runs the legacy
       four-step validation chain then emits the composed tariff; the parent
       closes the dialog and performs the API call (uib-modal semantics). -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_TARIFF' : 'SETTING.EDIT_TARIFF') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.TARIFF_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.TARIFF_DIALOG_DESCRIPTION_MORE')"
            />
            <div class="row">
              <div class="col-sm-4 b-r">
                <form
                  class="form-horizontal"
                  @submit.prevent
                >
                  <div class="form-group">
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.TARIFF_NAME') }}<span class="text-danger">*</span>
                    </label>
                    <div class="col-sm-7">
                      <input
                        v-model="model.name"
                        type="text"
                        class="form-control"
                        required
                        :placeholder="t('SETTING.INPUT_TARIFF_NAME_PLACEHOLDER')"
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
                      {{ t('SETTING.TARIFF_TYPE') }}<span class="text-danger">*</span>
                    </label>
                    <div class="col-sm-7">
                      <select
                        v-model="model.tariff_type"
                        class="form-control m-b"
                        disabled
                      >
                        <option value="timeofuse">
                          {{ t('SETTING.TIMEOFUSE') }}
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
                        v-model="model.unit_of_price"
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
                      {{ t('SETTING.TARIFF_VALID_FROM') }}<span class="text-danger">*</span>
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
                      {{ t('SETTING.TARIFF_VALID_THROUGH') }}<span class="text-danger">*</span>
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
                  :visible="model.tariff_type === 'timeofuse'"
                  show-peak-type
                  numeric-key="price"
                  :numeric-label="t('SETTING.PRICE')"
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
  tariff: { type: Object, default: null },
  categories: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const touTable = ref(null);

// Legacy defaults: valid_from = now, valid_through = 31 Dec this year 23:59:59.
const model = reactive(
  props.tariff
    ? { ...props.tariff, valid_from: toInputValue(props.tariff.valid_from), valid_through: toInputValue(props.tariff.valid_through) }
    : {
        name: '',
        tariff_type: 'timeofuse',
        unit_of_price: '',
        valid_from: nowInputValue(),
        valid_through: endOfYearInputValue()
      }
);

const energyCategoryId = ref(props.tariff && props.tariff.energy_category ? props.tariff.energy_category.id : null);
// Edit seeds the period list from the tariff row (legacy $scope.timeofuse = tariff.timeofuse);
// operate on a copy so cancelling does not mutate the list row.
const timeofuse = reactive(props.tariff && props.tariff.timeofuse ? [...props.tariff.timeofuse] : []);

const error = reactive({ show: false, message: '' });
const validityError = reactive({ show: false, message: '' });

const canSave = computed(
  () =>
    model.tariff_type === 'timeofuse' &&
    !!model.name &&
    !!energyCategoryId.value &&
    !!model.unit_of_price &&
    timeofuse.length > 0
);

// Legacy add(): reject end<=start and any overlap against the pending list,
// then prepend the new period (unshift when the list is non-empty) and reset
// the template row.
function onAddPeriod(row) {
  if (isEndTimeBeforeStartTime(row.start_time_of_day, row.end_time_of_day)) {
    error.show = true;
    error.message = t('SETTING.END_TIME_SHOULD_BE_AFTER_START_TIME');
    return;
  }
  const temp = [...timeofuse, row];
  if (temp.length > 1 && checkTimeOverlap(temp)) {
    error.show = true;
    error.message = t('SETTING.TARIFF_TIME_PERIODS_OVERLAP');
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

// Legacy ok(): the four-step validation chain, then attach timeofuse and
// normalise the two timestamps to YYYY-MM-DDTHH:mm:ss before emitting.
function ok() {
  for (let i = 0; i < timeofuse.length; i += 1) {
    const item = timeofuse[i];
    if (isEndTimeBeforeStartTime(item.start_time_of_day, item.end_time_of_day)) {
      error.show = true;
      error.message = t('SETTING.END_TIME_SHOULD_BE_AFTER_START_TIME');
      return;
    }
  }
  if (model.tariff_type === 'timeofuse' && timeofuse.length > 0) {
    if (checkTimeOverlap(timeofuse)) {
      error.show = true;
      error.message = t('SETTING.TARIFF_TIME_PERIODS_OVERLAP');
      return;
    }
    if (!checkFullDayCoverage(timeofuse)) {
      error.show = true;
      error.message = t('SETTING.TARIFF_NOT_FULL_DAY_COVERAGE');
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

  const tariff = { ...model };
  tariff.energy_category = { id: energyCategoryId.value };
  if (model.tariff_type === 'timeofuse') {
    tariff.timeofuse = timeofuse.map((row) => ({ ...row }));
  }
  tariff.valid_from = toSubmitValue(model.valid_from);
  tariff.valid_through = toSubmitValue(model.valid_through);
  emit('save', tariff);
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
