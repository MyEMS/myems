<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.KNOWLEDGE_FILE_DESCRIPTION')"
      :more-text="t('SETTING.KNOWLEDGE_FILE_DESCRIPTION_MORE')"
    />
    <FileUploadPanel
      v-write
      :accept="acceptedFiles"
      @select="onFileSelected"
    />
    <DataTable
      :columns="columns"
      :rows="knowledgefiles"
    >
      <template #cell-file_name="{ row }">
        <a
          href="#"
          @click.prevent="downloadKnowledgeFile(row)"
        >{{ row.file_name }}</a>
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          @click.prevent="restoreKnowledgeFile(row)"
        >{{ t('SETTING.RESTORE') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="confirmDelete(row)"
        >{{ t('KNOWLEDGEFILE.DELETE') }}</a>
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
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import FileUploadPanel from '@/components/FileUploadPanel.vue';
import { useToaster } from '@/composables/useToaster';
import { downloadUpload } from '@/utils/download';
import {
  listKnowledgeFiles,
  uploadKnowledgeFile,
  restoreKnowledgeFile as restoreKnowledgeFileApi,
  deleteKnowledgeFile
} from '@/api/knowledgefile';

// Knowledge file tab, a port of knowledgefile.html + KnowledgeFileController.
// The legacy dropzone (url /knowledgefiles, acceptedFiles
// '.xlsx,.xls,.pdf,.docx,.doc,.dwg,.jpg,.png,.csv', maxFilesize 100) now uses
// the shared FileUploadPanel, which forwards the chosen file; uploadKnowledgeFile
// posts it as multipart field "file" so the auth interceptor adds the
// User-UUID / Token headers. The file name is a download link to /upload/{uuid}.
// Unlike the data-repair file tab there is no $interval polling here - the legacy
// controller only reloads after an action - so the list refreshes on demand.

const { t } = useI18n();
const toaster = useToaster();

const acceptedFiles = '.xlsx,.xls,.pdf,.docx,.doc,.dwg,.jpg,.png,.csv';

const knowledgefiles = ref([]);
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'file_name', label: t('SETTING.NAME') },
  { key: 'user_display_name', label: t('KNOWLEDGEFILE.UPLOAD_USER') },
  { key: 'upload_datetime', label: t('KNOWLEDGEFILE.UPLOAD_TIME') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function downloadKnowledgeFile(row) {
  downloadUpload(row.uuid, row.file_name).catch((err) => {
    toaster.pop({
      type: 'error',
      title: t('API.ERROR'),
      body: t((err && err.description) || 'API.ERROR'),
      showCloseButton: true
    });
  });
}

function loadKnowledgeFiles() {
  listKnowledgeFiles()
    .then((response) => {
      knowledgefiles.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

// legacy dropzone success callback: SUCCESS_ADD_BODY templated with file.name
function onFileSelected(file) {
  uploadKnowledgeFile(file)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template: file.name }),
        showCloseButton: true
      });
      loadKnowledgeFiles();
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

function restoreKnowledgeFile(row) {
  restoreKnowledgeFileApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('SETTING.RESTORE_SUCCESS'),
        showCloseButton: true
      });
      loadKnowledgeFiles();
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
  const template = t('SETTING.KNOWLEDGEFILE');
  deleteKnowledgeFile(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadKnowledgeFiles();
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
  loadKnowledgeFiles();
});
</script>
