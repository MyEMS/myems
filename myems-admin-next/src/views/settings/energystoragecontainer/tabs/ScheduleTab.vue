<template>
  <div class="panel-body">
    <div class="row">
      <div class="col-lg-3">
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('COMMON.ENERGY_STORAGE_CONTAINER') }}
          </div>
          <div class="panel-body">
            <form @submit.prevent>
              <div class="form-group no-margin">
                <label>{{ t('SETTING.SELECT_ENERGY_STORAGE_CONTAINER') }}</label>
                <select
                  class="form-control"
                  :value="currentEnergyStorageContainer ? currentEnergyStorageContainer.id : ''"
                  @change="onContainerChange"
                >
                  <option
                    value=""
                    disabled
                    hidden
                  >
                    {{ t('COMMON.PLACEHOLDER') }}
                  </option>
                  <option
                    v-for="container in energystoragecontainers"
                    :key="container.id"
                    :value="container.id"
                  >
                    {{ container.name }}
                  </option>
                </select>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="col-lg-9">
        <!-- Legacy #scheduleTable: header row + an inline add row (the template
             lives in thead), data rows with a delete action only, and the
             footable pagination (data-page-size="10"). -->
        <table
          id="scheduleTable"
          class="footable table table-bordered table-hover"
        >
          <thead>
            <tr>
              <th class="text-center">
                {{ t('SETTING.SCHEDULE_START_TIME') }}
              </th>
              <th class="text-center">
                {{ t('SETTING.SCHEDULE_END_TIME') }}
              </th>
              <th class="text-center">
                {{ t('SETTING.PEAK_TYPE') }}
              </th>
              <th class="text-center">
                {{ t('SETTING.SCHEDULE_POWER') }} kW
              </th>
              <th class="text-center">
                {{ t('SETTING.ACTION') }}
              </th>
            </tr>
            <tr>
              <td class="text-center sm">
                <div>
                  <TimeSelect
                    v-model="form.start_hour"
                    :options="hourOptions"
                    @update:model-value="resetScheduleError"
                  />
                  :
                  <TimeSelect
                    v-model="form.start_min"
                    :options="minOptions"
                    @update:model-value="resetScheduleError"
                  />
                  :
                  <TimeSelect
                    v-model="form.start_second"
                    :options="secondOptions"
                    @update:model-value="resetScheduleError"
                  />
                </div>
              </td>
              <td class="text-center sm">
                <div>
                  <TimeSelect
                    v-model="form.end_hour"
                    :options="hourOptions"
                    @update:model-value="resetScheduleError"
                  />
                  :
                  <TimeSelect
                    v-model="form.end_min"
                    :options="minOptions"
                    @update:model-value="resetScheduleError"
                  />
                  :
                  <TimeSelect
                    v-model="form.end_second"
                    :options="secondOptions"
                    @update:model-value="resetScheduleError"
                  />
                </div>
              </td>
              <td class="text-center sm">
                <select
                  v-model="form.peak_type"
                  class="form-control input-sm sm"
                  @change="resetScheduleError"
                >
                  <option value="toppeak">
                    {{ t('COMMON.TARIFF.TOPPEAK') }}
                  </option>
                  <option value="onpeak">
                    {{ t('COMMON.TARIFF.ONPEAK') }}
                  </option>
                  <option value="midpeak">
                    {{ t('COMMON.TARIFF.MIDPEAK') }}
                  </option>
                  <option value="offpeak">
                    {{ t('COMMON.TARIFF.OFFPEAK') }}
                  </option>
                  <option value="deep">
                    {{ t('COMMON.TARIFF.DEEP') }}
                  </option>
                </select>
              </td>
              <td class="text-center sm">
                <input
                  v-model="form.power"
                  type="number"
                  min="-10000"
                  step="0.01"
                  class="form-control input-sm"
                  @input="resetScheduleError"
                >
              </td>
              <td class="text-center sm">
                <a
                  v-write
                  class="btn btn-primary btn-rounded btn-xs"
                  href="#"
                  @click.prevent="addSchedule"
                >{{ t('SETTING.ADD') }}</a>
              </td>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="schedule in pagedSchedules"
              :key="schedule.id"
            >
              <td class="text-center sm">
                {{ schedule.start_time_of_day }}
              </td>
              <td class="text-center sm">
                {{ schedule.end_time_of_day }}
              </td>
              <td class="text-center sm">
                {{ t(peakTypeLabel[schedule.peak_type] || schedule.peak_type) }}
              </td>
              <td class="text-center sm">
                {{ schedule.power }}
              </td>
              <td class="text-center sm">
                <a
                  v-show="showAdd"
                  v-write
                  class="btn btn-danger btn-rounded btn-xs"
                  href="#"
                  @click.prevent="confirmDelete(schedule)"
                >{{ t('SETTING.DELETE') }}</a>
              </td>
            </tr>
          </tbody>
          <tfoot v-if="pageCount > 1">
            <tr>
              <td colspan="7">
                <ul class="pagination pull-right">
                  <li
                    v-for="page in pageCount"
                    :key="page"
                    :class="{ active: page === pageRef }"
                  >
                    <a
                      href="#"
                      @click.prevent="goto(page)"
                    >{{ page }}</a>
                  </li>
                </ul>
              </td>
            </tr>
          </tfoot>
        </table>
        <div
          v-show="error.show"
          class="alert alert-danger"
          role="alert"
        >
          {{ error.message }}
        </div>
      </div>
    </div>

    <AppConfirm
      v-if="deleting"
      :title="t('SWEET.TITLE')"
      :text="t('SWEET.TEXT')"
      :confirm-text="t('SWEET.CONFIRM_BUTTON_TEXT')"
      :cancel-text="t('SWEET.CANCEL_BUTTON_TEXT')"
      @confirm="onDeleteConfirmed"
      @cancel="deleting = null"
    />
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import AppConfirm from '@/components/AppConfirm.vue';
import TimeSelect from '@/components/TimeSelect.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listEnergyStorageContainers,
  listEnergyStorageContainerSchedules,
  createEnergyStorageContainerSchedule,
  deleteEnergyStorageContainerSchedule
} from '@/api/energystoragecontainer';

// Schedule tab, a port of energystoragecontainer.html (eleventh uib-tab) +
// EnergyStorageContainerScheduleController. A container selector on the left and
// the #scheduleTable on the right: the second thead row is the inline add
// template (hour 00-23, min {00,30,59}, second {00,59}, five peak types, power
// min=-10000 step=0.01) and every control clears the error banner like the
// legacy ng-change. Data rows only carry a DELETE action, shown once a container
// has been selected (legacy is_show_add_energystoragecontainer_schedule), and an
// alert-danger banner sits under the table. The legacy ModalAdd/ModalEdit
// EnergyStorageContainerScheduleCtrl pair + energystoragecontainerschedule
// .model.html are dead code (no button opens them) and are not ported.
// addEnergyStorageContainerSchedule validates, in order: a container must be
// selected, peak_type/power must be filled, power must be a number within
// -10000..10000, the end time must be after the start time and the period must
// not overlap an existing one; failures only show the banner (no toast), a
// failed POST shows the banner and an error toast.
// version bumps re-read the container options (legacy
// handleBroadcastEnergyStorageContainerChanged).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

// legacy PEAK_TYPE constant -> COMMON.TARIFF.* translation keys
const peakTypeLabel = {
  toppeak: 'COMMON.TARIFF.TOPPEAK',
  onpeak: 'COMMON.TARIFF.ONPEAK',
  midpeak: 'COMMON.TARIFF.MIDPEAK',
  offpeak: 'COMMON.TARIFF.OFFPEAK',
  deep: 'COMMON.TARIFF.DEEP'
};

const hourOptions = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
// legacy option lists are hardcoded: minutes 00/30/59, seconds 00/59
const minOptions = ['00', '30', '59'];
const secondOptions = ['00', '59'];

const energystoragecontainers = ref([]);
const energystoragecontainerschedules = ref([]);
const currentEnergyStorageContainer = ref(null);
const showAdd = ref(false); // legacy is_show_add_energystoragecontainer_schedule
const deleting = ref(null);
const pageRef = ref(1);
const pageSize = 10; // legacy data-page-size

const error = reactive({ show: false, message: '' });

// legacy resetScheduleForm defaults
function defaultForm() {
  return {
    start_hour: '00',
    start_min: '00',
    start_second: '00',
    end_hour: '23',
    end_min: '59',
    end_second: '59',
    peak_type: 'midpeak',
    power: 50
  };
}

const form = reactive(defaultForm());

function resetScheduleForm() {
  Object.assign(form, defaultForm());
}

function resetScheduleError() {
  error.show = false;
  error.message = '';
}

const pageCount = computed(() => Math.max(1, Math.ceil(energystoragecontainerschedules.value.length / pageSize)));

const pagedSchedules = computed(() => {
  const start = (pageRef.value - 1) * pageSize;
  return energystoragecontainerschedules.value.slice(start, start + pageSize);
});

function goto(page) {
  pageRef.value = page;
}

function timeToSeconds(timeStr) {
  if (!timeStr) {
    return 0;
  }
  const parts = timeStr.split(':');
  return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
}

// legacy isEndTimeBeforeStartTime
function isEndTimeBeforeStartTime(startTime, endTime) {
  if (!startTime || !endTime) {
    return true;
  }
  return timeToSeconds(endTime) <= timeToSeconds(startTime);
}

// legacy hasOverlapWithExisting (no excludeId: the tab has no edit path)
function hasOverlapWithExisting(startTimeOfDay, endTimeOfDay) {
  if (!energystoragecontainerschedules.value.length) {
    return false;
  }
  const newStart = timeToSeconds(startTimeOfDay);
  const newEnd = timeToSeconds(endTimeOfDay);
  return energystoragecontainerschedules.value.some((schedule) => {
    const existingStart = timeToSeconds(schedule.start_time_of_day);
    const existingEnd = timeToSeconds(schedule.end_time_of_day);
    return newStart < existingEnd && newEnd > existingStart;
  });
}

function showError(message) {
  error.show = true;
  error.message = message;
}

function loadContainers() {
  listEnergyStorageContainers()
    .then((response) => {
      energystoragecontainers.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadSchedules(containerId) {
  listEnergyStorageContainerSchedules(containerId)
    .then((response) => {
      energystoragecontainerschedules.value = response.status === 200 ? response.data : [];
      if (pageRef.value > pageCount.value) {
        pageRef.value = pageCount.value;
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onContainerChange(event) {
  const containerId = event.target.value;
  const container = energystoragecontainers.value.find((item) => String(item.id) === String(containerId));
  if (!container) {
    return;
  }
  resetScheduleError();
  resetScheduleForm();
  currentEnergyStorageContainer.value = container;
  showAdd.value = true;
  loadSchedules(container.id);
}

function addSchedule() {
  resetScheduleError();
  if (!currentEnergyStorageContainer.value || !currentEnergyStorageContainer.value.id) {
    showError(t('SETTING.SELECT_ENERGY_STORAGE_CONTAINER'));
    return;
  }
  if (form.peak_type == null || form.peak_type === '' || form.power === null || form.power === undefined || form.power === '') {
    showError(t('SETTING.INVALID_INPUT_HINT'));
    return;
  }
  const power = Number(form.power);
  if (Number.isNaN(power) || power < -10000 || power > 10000) {
    showError(t('SETTING.INVALID_INPUT_HINT'));
    return;
  }
  const startTimeOfDay = form.start_hour + ':' + form.start_min + ':' + form.start_second;
  const endTimeOfDay = form.end_hour + ':' + form.end_min + ':' + form.end_second;
  if (isEndTimeBeforeStartTime(startTimeOfDay, endTimeOfDay)) {
    showError(t('SETTING.END_TIME_SHOULD_BE_AFTER_START_TIME'));
    return;
  }
  if (hasOverlapWithExisting(startTimeOfDay, endTimeOfDay)) {
    showError(t('SETTING.TIME_PERIOD_OVERLAP_ERROR'));
    return;
  }
  const payload = {
    start_time_of_day: startTimeOfDay,
    end_time_of_day: endTimeOfDay,
    peak_type: form.peak_type,
    power
  };
  const template = t('SETTING.SCHEDULE');
  createEnergyStorageContainerSchedule(currentEnergyStorageContainer.value.id, payload)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadSchedules(currentEnergyStorageContainer.value.id);
      resetScheduleError();
      resetScheduleForm();
    })
    .catch((err) => {
      const message = t((err && err.description) || 'SETTING.INVALID_INPUT_HINT');
      showError(message);
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_ADD_BODY', { template }),
        body: message,
        showCloseButton: true
      });
    });
}

function confirmDelete(row) {
  deleting.value = row;
}

function onDeleteConfirmed() {
  const row = deleting.value;
  deleting.value = null;
  const template = t('SETTING.SCHEDULE');
  deleteEnergyStorageContainerSchedule(currentEnergyStorageContainer.value.id, row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadSchedules(currentEnergyStorageContainer.value.id);
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_DELETE_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

watch(
  () => props.version,
  () => {
    loadContainers();
  }
);

onMounted(() => {
  loadContainers();
});
</script>

<style scoped>
.sm {
  font-size: 12px;
}
td.sm select,
td.sm input {
  display: inline-block;
  width: auto;
}
</style>
