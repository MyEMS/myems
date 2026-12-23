<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.DATA_REPAIR_FILE_DESCRIPTION')"
      :more-text="t('SETTING.DATA_REPAIR_FILE_DESCRIPTION_MORE')"
    />
    <FileUploadPanel
      v-write
      @select="onFileSelected"
    />
    <!-- Download template button (views/template/data_repair_sample.xlsx) -->
    <div class="row template-download-row">
      <div class="col-md-12">
        <a
          href="/views/template/data_repair_sample.xlsx"
          download
          class="btn btn-success btn-rounded"
        >
          <i class="fa fa-download" />
          {{ t('SETTING.DOWNLOAD_DATA_REPAIR_TEMPLATE') }}
        </a>
      </div>
    </div>
    <DataTable
      :columns="columns"
      :rows="datarepairfiles"
    >
      <template #cell-file_name="{ row }">
        <a
          href="#"
          @click.prevent="downloadDataRepairFile(row)"
        >{{ row.file_name }}</a>
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          @click.prevent="restoreDataRepairFile(row)"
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
import {
  listDataRepairFiles,
  uploadDataRepairFile,
  restoreDataRepairFile as restoreDataRepairFileApi,
  deleteDataRepairFile
} from '@/api/datarepairfile';

// Data repair file tab, a port of datasource.html (third uib-tab) +
// DataRepairFileController. The legacy dropzone posted multipart field "file"
// to /datarepairfiles; uploads now go through uploadDataRepairFile (axios
// FormData). The list is polled every 8 seconds like the legacy $interval,
// and the timer is cleared on unmount ($destroy).

const { t } = useI18n();
const toaster = useToaster();

const datarepairfiles = ref([]);
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'file_name', label: t('SETTING.NAME') },
  { key: 'status', label: t('SETTING.STATUS') },
  { key: 'upload_datetime', label: t('SETTING.UPLOAD_TIME') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function downloadDataRepairFile(row) {
  downloadUpload(row.uuid, row.file_name).catch((err) => {
    toaster.pop({
      type: 'error',
      title: t('API.ERROR'),
      body: t((err && err.description) || 'API.ERROR'),
      showCloseButton: true
    });
  });
}

function loadDataRepairFiles() {
  listDataRepairFiles()
    .then((response) => {
      datarepairfiles.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

// legacy dropzone success callback: SUCCESS_ADD_BODY templated with file.name
function onFileSelected(file) {
  uploadDataRepairFile(file)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template: file.name }),
        showCloseButton: true
      });
      loadDataRepairFiles();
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

function restoreDataRepairFile(row) {
  restoreDataRepairFileApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('SETTING.RESTORE_SUCCESS'),
        showCloseButton: true
      });
      loadDataRepairFiles();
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
  const template = t('SETTING.DATA_REPAIR_FILE');
  deleteDataRepairFile(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadDataRepairFiles();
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
  loadDataRepairFiles();
  refreshTimer = setInterval(loadDataRepairFiles, 1000 * 8);
});

onBeforeUnmount(() => {
  if (refreshTimer) {
    clearInterval(refreshTimer);
  }
});
</script>
