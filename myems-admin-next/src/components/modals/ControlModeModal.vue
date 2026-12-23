<template>
  <!-- Add/edit dialog for one control mode, a port of
       views/settings/controlmode/controlmode.model.html +
       ModalAdd/EditControlModeCtrl. Left column: name + is-active checkbox.
       Right column: the power-time dynamic table (reuses TimeOfDayTable with
       the power_value numeric column). Save is disabled until a name is set
       and at least one period exists (legacy ng-disabled). ok() runs the
       legacy validation chain then emits the composed control mode; the parent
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
              {{ t(operation === 'add' ? 'SETTING.ADD_CONTROL_MODE' : 'SETTING.EDIT_CONTROL_MODE') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <div class="row">
              <div class="col-sm-4 b-r">
                <form
                  class="form-horizontal"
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
                      >
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="col-sm-5 control-label">
                      {{ t('SETTING.IS_ACTIVE') }}
                    </label>
                    <div class="col-sm-7">
                      <div class="checkbox checkbox-success">
                        <input
                          id="chk_controlmode_isactive"
                          v-model="model.is_active"
                          type="checkbox"
                        >
                        <label for="chk_controlmode_isactive">{{ t('SETTING.IS_ACTIVE') }}</label>
                      </div>
                    </div>
                  </div>
                </form>
              </div>
              <div class="col-sm-8">
                <TimeOfDayTable
                  ref="touTable"
                  :rows="times"
                  :show-peak-type="false"
                  numeric-key="power_value"
                  numeric-step="0.1"
                  :numeric-label="t('SETTING.POWER_VALUE')"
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
import TimeOfDayTable from '@/components/TimeOfDayTable.vue';
import { isEndTimeBeforeStartTime, checkTimeOverlap, checkFullDayCoverage } from '@/utils/timeofday';

const props = defineProps({
  operation: { type: String, required: true }, // 'add' | 'edit'
  controlmode: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const touTable = ref(null);

// Legacy add: controlmode = {is_active: false}. Edit: seed from the row.
const model = reactive(
  props.controlmode
    ? { ...props.controlmode }
    : { name: '', is_active: false }
);

// Edit seeds the period list from the row (legacy $scope.times = controlmode.times);
// operate on a copy so cancelling does not mutate the list row.
const times = reactive(props.controlmode && props.controlmode.times ? [...props.controlmode.times] : []);

const error = reactive({ show: false, message: '' });

// legacy ng-disabled="!(controlmode.name && times.length > 0)"
const canSave = computed(() => !!model.name && times.length > 0);

// Legacy add(): only rejects an empty interval (end <= start). The overlap and
// full-day coverage checks are deferred to ok(). New periods are prepended
// (unshift) once the list is non-empty, then the template row resets.
function onAddPeriod(row) {
  if (isEndTimeBeforeStartTime(row.start_time_of_day, row.end_time_of_day)) {
    error.show = true;
    error.message = t('SETTING.END_TIME_SHOULD_BE_AFTER_START_TIME');
    return;
  }
  error.show = false;
  error.message = '';
  if (times.length > 0) {
    times.unshift(row);
  } else {
    times.push(row);
  }
  if (touTable.value) {
    touTable.value.reset();
  }
}

function onDeletePeriod(index) {
  times.splice(index, 1);
}

// Legacy ok(): per-item end<=start, then overlap, then full-day coverage.
function ok() {
  for (let i = 0; i < times.length; i += 1) {
    const item = times[i];
    if (isEndTimeBeforeStartTime(item.start_time_of_day, item.end_time_of_day)) {
      error.show = true;
      error.message = t('SETTING.END_TIME_SHOULD_BE_AFTER_START_TIME');
      return;
    }
  }
  if (times.length > 0) {
    if (checkTimeOverlap(times)) {
      error.show = true;
      error.message = t('SETTING.TIME_PERIOD_OVERLAP_ERROR');
      return;
    }
    if (!checkFullDayCoverage(times)) {
      error.show = true;
      error.message = t('SETTING.CONTROL_MODE_NOT_FULL_DAY_COVERAGE');
      return;
    }
  }
  error.show = false;
  error.message = '';
  emit('save', { ...model, times: times.map((row) => ({ ...row })) });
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
