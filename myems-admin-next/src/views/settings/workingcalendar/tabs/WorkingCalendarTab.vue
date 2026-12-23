<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.WORKING_CALENDAR_DESCRIPTION')"
      :more-text="t('SETTING.WORKING_CALENDAR_DESCRIPTION_MORE')"
    />
    <div class="mb-3">
      <a
        v-write
        class="btn btn-primary btn-rounded btn-outline"
        href="#"
        @click.prevent="addCalendar"
      >
        <i class="fa fa-plus-circle" />
        {{ t('WORKING_CALENDAR.ADD_WORKING_CALENDAR') }}
      </a>
      <a
        v-write
        class="btn btn-primary btn-rounded btn-outline"
        href="#"
        style="margin-left:4px"
        @click.prevent="importing = true"
      >
        <i class="fa fa-plus-circle" />
        {{ t('SETTING.IMPORT') }}
      </a>
    </div>
    <DataTable
      :columns="columns"
      :rows="calendars"
    >
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editCalendar(row)"
        >{{ t('SETTING.EDIT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
        <a
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="exportCalendarRow(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="cloneCalendarRow(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <WorkingCalendarModal
      v-if="modal"
      :operation="modal.operation"
      :working-calendar="modal.workingCalendar"
      @save="onModalSave"
      @cancel="modal = null"
    />

    <JsonExportModal
      v-if="exportData !== null"
      :exportdata="exportData"
      @close="exportData = null"
    />

    <JsonImportModal
      v-if="importing"
      :description="t('SETTING.IMPORT_WORKING_CALENDAR_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_WORKING_CALENDAR_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_WORKING_CALENDAR_FORMAT_HINT')"
      @submit="onImportSubmit"
      @close="importing = false"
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
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import JsonExportModal from '@/components/JsonExportModal.vue';
import JsonImportModal from '@/components/JsonImportModal.vue';
import WorkingCalendarModal from '@/components/modals/WorkingCalendarModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listWorkingCalendars,
  createWorkingCalendar,
  updateWorkingCalendar,
  deleteWorkingCalendar,
  exportWorkingCalendar,
  importWorkingCalendar,
  cloneWorkingCalendar
} from '@/api/workingcalendar';

// Working calendar list tab, a port of workingcalendar.html (first uib-tab) +
// WorkingCalendarController. Add / edit / delete / export / import / clone
// mirror the legacy toasts; every change emits("changed") so the non working
// day tab reloads its calendar select (the legacy master relay
// handleEmitWorkingCalendarChanged -> handleBroadcastWorkingCalendarChanged).
// The legacy had no search box on this tab, so none is rendered.

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const calendars = ref([]);
const modal = ref(null);
const deleting = ref(null);
const exportData = ref(null);
const importing = ref(false);

const importTemplate = JSON.stringify(
  {
    name: 'Working Calendar Name',
    description: 'Working calendar description',
    non_working_days: [
      {
        date_local: '2026-01-01',
        description: "New Year's Day"
      }
    ]
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  {
    key: 'description',
    label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')'
  },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadCalendars() {
  listWorkingCalendars()
    .then((response) => {
      calendars.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function addCalendar() {
  modal.value = { operation: 'add', workingCalendar: null };
}

function editCalendar(row) {
  modal.value = { operation: 'edit', workingCalendar: row };
}

function onModalSave(calendar) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('COMMON.WORKING_CALENDAR');
  const request = isEdit ? updateWorkingCalendar(calendar) : createWorkingCalendar(calendar);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadCalendars();
      emit('changed');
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

function confirmDelete(row) {
  deleting.value = row;
}

function onDeleteConfirmed() {
  const row = deleting.value;
  deleting.value = null;
  const template = t('COMMON.WORKING_CALENDAR');
  deleteWorkingCalendar(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadCalendars();
      emit('changed');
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

function exportCalendarRow(row) {
  exportWorkingCalendar(row.id)
    .then((response) => {
      exportData.value = response.status === 200 ? JSON.stringify(response.data) : null;
    })
    .catch((err) => {
      exportData.value = null;
      notifyLoadError(err);
    });
}

function onImportSubmit(parsed) {
  importing.value = false;
  const template = t('COMMON.WORKING_CALENDAR');
  importWorkingCalendar(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadCalendars();
      emit('changed');
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_ADD_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function cloneCalendarRow(row) {
  const template = t('COMMON.WORKING_CALENDAR');
  cloneWorkingCalendar(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadCalendars();
      emit('changed');
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_ADD_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

onMounted(() => {
  loadCalendars();
});
</script>
