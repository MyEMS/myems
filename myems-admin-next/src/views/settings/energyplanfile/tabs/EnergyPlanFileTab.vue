<template>
  <div class="panel-body">
    <FileUploadPanel
      v-write
      :accept="acceptedFiles"
      @select="onFileSelected"
    />
    <DataTable
      :columns="columns"
      :rows="energyplanfiles"
    >
      <template #cell-file_name="{ row }">
        <a
          href="#"
          @click.prevent="downloadEnergyPlanFile(row)"
        >{{ row.file_name }}</a>
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          @click.prevent="restoreEnergyPlanFile(row)"
        >{{ t('SETTING.RESTORE') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
      </template>
    </DataTable>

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
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import FileUploadPanel from '@/components/FileUploadPanel.vue';
import { useToaster } from '@/composables/useToaster';
import { downloadUpload } from '@/utils/download';
import {
  listEnergyPlanFiles,
  uploadEnergyPlanFile,
  restoreEnergyPlanFile as restoreFileApi,
  deleteEnergyPlanFile as deleteFileApi
} from '@/api/energyplanfile';

// Energy plan file tab, a port of energyplanfile.html +
// EnergyPlanFileController: the legacy dropzone (url /energyplanfiles,
// acceptedFiles '.xlsx', maxFilesize 100) now uses the shared
// FileUploadPanel, which forwards the chosen file; uploadEnergyPlanFile posts
// it as multipart field "file" so the auth interceptor adds the User-UUID /
// Token headers. The file name is a download link to /upload/{uuid}. The
// legacy $interval re-loaded the list every 8 seconds (restore picks a new
// latest file, so the status column changes server side); the polling timer
// reproduces that and is cleared on unmount like the legacy $destroy hook.
// The delete toast template is SETTING.OFFLINE_METER_FILE verbatim from the
// legacy controller (a copy-paste quirk kept for 1:1 behaviour).

const { t } = useI18n();
const toaster = useToaster();

const acceptedFiles = '.xlsx';

const energyplanfiles = ref([]);
const deleting = ref(null);
let refreshTimer = null;

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'file_name', label: t('SETTING.NAME') },
  { key: 'status', label: t('SETTING.STATUS') },
  { key: 'upload_datetime', label: t('SETTING.UPLOAD_TIME') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function downloadEnergyPlanFile(row) {
  downloadUpload(row.uuid, row.file_name).catch((err) => {
    toaster.pop({
      type: 'error',
      title: t('API.ERROR'),
      body: t((err && err.description) || 'API.ERROR'),
      showCloseButton: true
    });
  });
}

function loadEnergyPlanFiles() {
  listEnergyPlanFiles()
    .then((response) => {
      energyplanfiles.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

// legacy dropzone success callback: SUCCESS_ADD_BODY templated with file.name
function onFileSelected(file) {
  uploadEnergyPlanFile(file)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template: file.name }),
        showCloseButton: true
      });
      loadEnergyPlanFiles();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_ADD_BODY', { template: file.name }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function restoreEnergyPlanFile(row) {
  restoreFileApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('SETTING.RESTORE_SUCCESS'),
        showCloseButton: true
      });
      loadEnergyPlanFiles();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t((err && err.title) || 'API.ERROR'),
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
  const template = t('SETTING.OFFLINE_METER_FILE');
  deleteFileApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadEnergyPlanFiles();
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

onMounted(() => {
  loadEnergyPlanFiles();
  refreshTimer = setInterval(loadEnergyPlanFiles, 1000 * 8);
});

onUnmounted(() => {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
});
</script>
