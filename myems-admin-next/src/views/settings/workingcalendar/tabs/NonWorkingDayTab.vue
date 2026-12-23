<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('WORKING_CALENDAR.NON_WORKING_DAY_DESCRIPTION')"
      :more-text="t('WORKING_CALENDAR.NON_WORKING_DAY_DESCRIPTION_MORE')"
    />
    <form
      class="form-horizontal"
      @submit.prevent
    >
      <div class="form-group">
        <label class="col-sm-2 control-label">
          {{ t('WORKING_CALENDAR.SELECT_WORKING_CALENDAR') }}:
        </label>
        <div class="col-sm-3">
          <select
            class="form-control"
            :value="currentCalendarId != null ? String(currentCalendarId) : ''"
            @change="onCalendarChange"
          >
            <option
              value=""
              disabled
              hidden
            >
              {{ t('COMMON.PLACEHOLDER') }}
            </option>
            <option
              v-for="calendar in calendars"
              :key="calendar.id"
              :value="String(calendar.id)"
            >
              {{ calendar.name }}
            </option>
          </select>
        </div>
      </div>
    </form>
    <div class="hr-line-dashed" />
    <div class="mb-3">
      <a
        v-write
        class="btn btn-primary btn-rounded btn-outline"
        :class="{ disabled: !currentCalendarId }"
        href="#"
        @click.prevent="currentCalendarId ? addNonWorkingDay() : null"
      >
        <i class="fa fa-plus-circle" />
        {{ t('SETTING.ADD_NON_WORKING_DAY') }}
      </a>
      <a
        v-write
        class="btn btn-success btn-rounded btn-outline"
        :class="{ disabled: !currentCalendarId }"
        href="#"
        style="margin-left:8px"
        @click.prevent="currentCalendarId ? batchAddWeekend() : null"
      >
        <i class="fa fa-calendar-plus-o" />
        {{ t('SETTING.BATCH_ADD_WEEKEND') }}
      </a>
    </div>
    <DataTable
      :columns="columns"
      :rows="nonWorkingDays"
    >
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editNonWorkingDay(row)"
        >{{ t('SETTING.EDIT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
      </template>
    </DataTable>

    <NonWorkingDayModal
      v-if="nwdModal"
      :operation="nwdModal.operation"
      :non-working-day="nwdModal.nonWorkingDay"
      :working-calendar="currentCalendar"
      @save="onNwdModalSave"
      @cancel="nwdModal = null"
    />

    <BatchWeekendModal
      v-if="batchModal"
      :working-calendar="currentCalendar"
      @submit="onBatchSubmit"
      @cancel="batchModal = null"
    />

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
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import NonWorkingDayModal from '@/components/modals/NonWorkingDayModal.vue';
import BatchWeekendModal from '@/components/modals/BatchWeekendModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listWorkingCalendars,
  listNonWorkingDays,
  createNonWorkingDay,
  updateNonWorkingDay,
  deleteNonWorkingDay
} from '@/api/workingcalendar';

// Non working day tab, a port of workingcalendar.html (second uib-tab) +
// WorkingCalendarNonWorkingDayController. A calendar select (legacy ui-select,
// replaced by a native select) drives which non working days are listed; the
// legacy auto-selects the first calendar once the list loads, so we do the same.
// Add / edit / delete and the batch weekend generator mirror the legacy toasts.
// The unused calendar-grid helpers (handleDays / changeMonth / days) rendered
// nothing in the legacy template and are intentionally omitted. When the parent
// bumps `version` (tab 1 changed calendars) the select reloads, preserving the
// current selection.

const props = defineProps({
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const calendars = ref([]);
const currentCalendarId = ref(null);
const nonWorkingDays = ref([]);
const nwdModal = ref(null);
const batchModal = ref(false);
const deleting = ref(null);

const currentCalendar = computed(
  () => calendars.value.find((c) => c.id === currentCalendarId.value) || null
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'date_local', label: t('WORKING_CALENDAR.DATE') },
  {
    key: 'description',
    label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')'
  },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function formatDate(date) {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return date.getFullYear() + '-' + m + '-' + d;
}

function loadNonWorkingDays(id) {
  if (!id) {
    nonWorkingDays.value = [];
    return;
  }
  listNonWorkingDays(id)
    .then((response) => {
      nonWorkingDays.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadCalendars() {
  listWorkingCalendars()
    .then((response) => {
      calendars.value = response.status === 200 ? response.data : [];
      if (calendars.value.length > 0 && !currentCalendar.value) {
        currentCalendarId.value = calendars.value[0].id;
        loadNonWorkingDays(currentCalendarId.value);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onCalendarChange(event) {
  const value = event.target.value;
  currentCalendarId.value = value === '' ? null : Number(value);
  loadNonWorkingDays(currentCalendarId.value);
}

function addNonWorkingDay() {
  nwdModal.value = { operation: 'add', nonWorkingDay: null };
}

function editNonWorkingDay(row) {
  nwdModal.value = { operation: 'edit', nonWorkingDay: row };
}

function onNwdModalSave(nonWorkingDay) {
  const isEdit = nwdModal.value.operation === 'edit';
  nwdModal.value = null;
  const template = isEdit ? t('SETTING.NON_WORKING_DAY') : t('COMMON.NON_WORKING_DAY');
  const request = isEdit
    ? updateNonWorkingDay(nonWorkingDay)
    : createNonWorkingDay(nonWorkingDay.working_calendar_id, nonWorkingDay);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadNonWorkingDays(currentCalendarId.value);
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t(isEdit ? 'TOASTER.ERROR_UPDATE_BODY' : 'TOASTER.ERROR_ADD_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function batchAddWeekend() {
  batchModal.value = true;
}

function onBatchSubmit(params) {
  batchModal.value = false;
  handleBatchAddWeekend(params);
}

function handleBatchAddWeekend(params) {
  const startDate = new Date(params.startDate + 'T00:00:00');
  const endDate = new Date(params.endDate + 'T00:00:00');
  const workingCalendarId = params.workingCalendarId;
  const description = params.description || '';

  if (startDate > endDate) {
    toaster.pop({
      type: 'error',
      title: t('TOASTER.ERROR_ADD_BODY'),
      body: t('SETTING.START_DATE_AFTER_END_DATE'),
      showCloseButton: true
    });
    return;
  }

  // Weekend days: Saturday (6) and Sunday (0), inclusive range.
  const weekendDates = [];
  const cursor = new Date(startDate);
  while (cursor <= endDate) {
    const day = cursor.getDay();
    if (day === 0 || day === 6) weekendDates.push(formatDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  if (weekendDates.length === 0) {
    toaster.pop({
      type: 'error',
      title: t('TOASTER.ERROR_ADD_BODY'),
      body: t('SETTING.NO_WEEKEND_IN_RANGE'),
      showCloseButton: true
    });
    return;
  }

  let successCount = 0;
  let failCount = 0;
  const total = weekendDates.length;
  const batchSize = 10;

  const runBatch = async () => {
    for (let i = 0; i < weekendDates.length; i += batchSize) {
      const batch = weekendDates.slice(i, i + batchSize);
      await Promise.all(batch.map((date) => createNonWorkingDay(workingCalendarId, {
        working_calendar_id: workingCalendarId,
        date_local: date,
        description
      }).then(() => {
        successCount += 1;
      }).catch(() => {
        failCount += 1;
      })));
    }
    const isSuccess = successCount > 0;
    toaster.pop({
      type: isSuccess ? 'success' : 'error',
      title: t(isSuccess ? 'TOASTER.SUCCESS_TITLE' : 'TOASTER.ERROR_ADD_BODY'),
      body: t('SETTING.BATCH_ADD_RESULT', { success: successCount, fail: failCount, total }),
      showCloseButton: true
    });
    loadNonWorkingDays(workingCalendarId);
  };

  runBatch();
}

function confirmDelete(row) {
  deleting.value = row;
}

function onDeleteConfirmed() {
  const row = deleting.value;
  deleting.value = null;
  const template = t('SETTING.NON_WORKING_DAY');
  deleteNonWorkingDay(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadNonWorkingDays(currentCalendarId.value);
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

// Reload the calendar select when tab 1 changes the calendar list; keep the
// current selection and refresh its non working days if it still exists.
watch(() => props.version, () => {
  listWorkingCalendars()
    .then((response) => {
      calendars.value = response.status === 200 ? response.data : [];
      if (currentCalendarId.value != null && !currentCalendar.value) {
        currentCalendarId.value = calendars.value.length > 0 ? calendars.value[0].id : null;
      }
      loadNonWorkingDays(currentCalendarId.value);
    })
    .catch((err) => {
      notifyLoadError(err);
    });
});

onMounted(() => {
  loadCalendars();
});
</script>
