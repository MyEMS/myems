<template>
  <div class="panel-body">
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      @click.prevent="addAdvancedReport"
    >
      <i class="fa fa-plus-circle" />
      {{ t('ADVANCED_REPORT.ADD_ADVANCED_REPORT') }}
    </a>
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      style="margin-left: 4px"
      @click.prevent="openImport"
    >
      <i class="fa fa-plus-circle" />
      {{ t('SETTING.IMPORT') }}
    </a>
    <br>
    <br>
    <DataTable
      :columns="columns"
      :rows="advancedReports"
    >
      <template #cell-is_enabled="{ row }">
        {{ row.is_enabled ? t('SETTING.ON') : t('SETTING.OFF') }}
      </template>
      <template #cell-is_run_immediately="{ row }">
        {{ row.is_run_immediately ? t('SETTING.ON') : t('SETTING.OFF') }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editAdvancedReport(row)"
        >{{ t('SETTING.EDIT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
        <a
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="exportAdvancedReport(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneAdvancedReport(row)"
        >{{ t('SETTING.CLONE') }}</a>
        <a
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="runAdvancedReport(row)"
        >{{ t('ADVANCED_REPORT.IS_RUN_IMMEDIATELY') }}</a>
      </template>
    </DataTable>

    <AdvancedReportModal
      v-if="modal"
      :operation="modal.operation"
      :advancedreport="modal.advancedreport"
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
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_ADVANCED_REPORT_FORMAT_HINT')"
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
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import JsonExportModal from '@/components/JsonExportModal.vue';
import JsonImportModal from '@/components/JsonImportModal.vue';
import AdvancedReportModal from '@/components/modals/AdvancedReportModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listAdvancedReports,
  createAdvancedReport,
  updateAdvancedReport,
  runAdvancedReport as runReportApi,
  deleteAdvancedReport as deleteReportApi,
  exportAdvancedReport as exportReportApi,
  importAdvancedReport,
  cloneAdvancedReport as cloneReportApi
} from '@/api/advancedreport';

// Advanced report list tab, a port of advancedreport.html (the single
// uib-tab) + AdvancedReportController: an 8-column table with add / import on
// top (no search box) and edit / delete / export / clone / run per row. The
// is_enabled / is_run_immediately cells render SETTING.ON / SETTING.OFF like
// the legacy ternaries. Toast templates keep the legacy mix: add / edit /
// delete use MENU.SETTINGS.ADVANCED_REPORT, clone / import use
// COMMON.ADVANCED_REPORT (verbatim from advancedreport.controller.js).

const { t } = useI18n();
const toaster = useToaster();

const advancedReports = ref([]);
const modal = ref(null); // { operation, advancedreport }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);

// Legacy import_template sample (importAdvancedReport in the controller),
// kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Advanced Report Name',
    expression: '{"period":"monthly"}',
    is_enabled: true,
    is_run_immediately: true,
    next_run_datetime: '2026-01-01T00:00:00'
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'is_enabled', label: t('ADVANCED_REPORT.IS_ENABLED') },
  { key: 'expression', label: t('ADVANCED_REPORT.EXPRESSION') },
  { key: 'last_run_datetime', label: t('ADVANCED_REPORT.LAST_RUN_DATETIME') },
  { key: 'next_run_datetime', label: t('ADVANCED_REPORT.NEXT_RUN_DATETIME') },
  { key: 'is_run_immediately', label: t('ADVANCED_REPORT.IS_RUN_IMMEDIATELY') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadAdvancedReports() {
  listAdvancedReports()
    .then((response) => {
      advancedReports.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function addAdvancedReport() {
  modal.value = { operation: 'add', advancedreport: null };
}

function editAdvancedReport(row) {
  modal.value = { operation: 'edit', advancedreport: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses); the
// whole object goes into the {"data": ...} envelope unchanged.
function onModalSave(report) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('MENU.SETTINGS.ADVANCED_REPORT');
  const request = isEdit ? updateAdvancedReport(report) : createAdvancedReport(report);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadAdvancedReports();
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

// Legacy runAdvancedReport: PUT /{id}/run with the row; the error toast uses
// the server title / description directly instead of the CRUD templates.
function runAdvancedReport(row) {
  runReportApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('ADVANCED_REPORT.RUN_SUBMITTED'),
        showCloseButton: true
      });
      loadAdvancedReports();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t((err && err.title) || 'TOASTER.SUCCESS_TITLE'),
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
  const template = t('MENU.SETTINGS.ADVANCED_REPORT');
  deleteReportApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadAdvancedReports();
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

function exportAdvancedReport(row) {
  exportReportApi(row.id)
    .then((response) => {
      exportData.value = response.status === 200 ? JSON.stringify(response.data) : null;
    })
    .catch((err) => {
      exportData.value = null;
      notifyLoadError(err);
    });
}

function cloneAdvancedReport(row) {
  const template = t('COMMON.ADVANCED_REPORT');
  cloneReportApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadAdvancedReports();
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

function openImport() {
  importing.value = true;
}

function onImportSubmit(importdata) {
  importing.value = false;
  const template = t('COMMON.ADVANCED_REPORT');
  importAdvancedReport(importdata)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadAdvancedReports();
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
  loadAdvancedReports();
});
</script>
