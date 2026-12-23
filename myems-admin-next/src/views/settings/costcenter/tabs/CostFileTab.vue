<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.COST_FILE_DESCRIPTION')"
      :more-text="t('SETTING.COST_FILE_DESCRIPTION_MORE')"
    />
    <FileUploadPanel
      v-write
      @select="onFileSelected"
    />
    <DataTable
      :columns="columns"
      :rows="costfiles"
    >
      <template #cell-file_name="{ row }">
        <a
          href="#"
          @click.prevent="downloadCostFile(row)"
        >{{ row.file_name }}</a>
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          @click.prevent="restoreCostFile(row)"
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
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import FileUploadPanel from '@/components/FileUploadPanel.vue';
import { useToaster } from '@/composables/useToaster';
import { downloadUpload } from '@/utils/download';
import { listCostFiles, uploadCostFile, restoreCostFile as restoreCostFileApi, deleteCostFile } from '@/api/costcenter';

// Cost file tab, a port of costcenter.html (fourth uib-tab) +
// CostFileController. The legacy dropzone posted multipart field "file" to
// /costfiles (20x/4xx callbacks + toaster); uploads now go through
// uploadCostFile (axios FormData). The list is polled every 8 seconds like
// the legacy $interval, and the timer is cleared on unmount ($destroy).

const { t } = useI18n();
const toaster = useToaster();

const costfiles = ref([]);
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'file_name', label: t('SETTING.NAME') },
  { key: 'status', label: t('SETTING.STATUS') },
  { key: 'upload_datetime', label: t('SETTING.UPLOAD_TIME') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function downloadCostFile(row) {
  downloadUpload(row.uuid, row.file_name).catch((err) => {
    toaster.pop({
      type: 'error',
      title: t('API.ERROR'),
      body: t((err && err.description) || 'API.ERROR'),
      showCloseButton: true
    });
  });
}

function loadCostFiles() {
  listCostFiles()
    .then((response) => {
      costfiles.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

// legacy dropzone success callback: SUCCESS_ADD_BODY templated with file.name
function onFileSelected(file) {
  uploadCostFile(file)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template: file.name }),
        showCloseButton: true
      });
      loadCostFiles();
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

function restoreCostFile(row) {
  restoreCostFileApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('SETTING.RESTORE_SUCCESS'),
        showCloseButton: true
      });
      loadCostFiles();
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

// Legacy quirk: the error toaster used TOASTER.COST_FILE which has no
// translation (raw key). Use SETTING.COST_FILE so both paths stay readable.
function onDeleteConfirmed() {
  const row = deleting.value;
  deleting.value = null;
  const template = t('SETTING.COST_FILE');
  deleteCostFile(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadCostFiles();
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

let refreshTimer = null;

onMounted(() => {
  loadCostFiles();
  refreshTimer = setInterval(loadCostFiles, 1000 * 8);
});

onBeforeUnmount(() => {
  if (refreshTimer) {
    clearInterval(refreshTimer);
  }
});
</script>
