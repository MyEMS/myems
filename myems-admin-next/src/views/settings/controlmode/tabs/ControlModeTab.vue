<template>
  <div class="panel-body">
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      @click.prevent="addControlMode"
    >
      <i class="fa fa-plus-circle" />
      {{ t('SETTING.ADD_CONTROL_MODE') }}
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
      :rows="controlmodes"
    >
      <template #cell-is_active="{ row }">
        {{ row.is_active === false ? t('SETTING.NO') : t('SETTING.YES') }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editControlMode(row)"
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
          @click.prevent="exportControlMode(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneControlMode(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <ControlModeModal
      v-if="modal"
      :operation="modal.operation"
      :controlmode="modal.controlmode"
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
      :import-template-hint="t('SETTING.IMPORT_CONTROL_MODE_FORMAT_HINT')"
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
import ControlModeModal from '@/components/modals/ControlModeModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listControlModes,
  createControlMode as createControlModeApi,
  updateControlMode as updateControlModeApi,
  deleteControlMode as deleteControlModeApi,
  exportControlMode as exportControlModeApi,
  importControlMode,
  cloneControlMode as cloneControlModeApi
} from '@/api/controlmode';

// Control Mode tab, a port of controlmode.html + ControlModeController. A
// single list (no search box in the legacy markup) with CRUD plus per-row
// JSON export and clone, and a top import button. The is-active column renders
// YES/NO like the legacy template.

const { t } = useI18n();
const toaster = useToaster();

const controlmodes = ref([]);
const modal = ref(null); // { operation, controlmode }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);

// Legacy import_template sample (importControlMode in controlmode.controller.js),
// kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Control Mode Name',
    is_active: true,
    times: [
      {
        start_time_of_day: '00:00:00',
        end_time_of_day: '08:00:00',
        power_value: 0
      }
    ]
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'is_active', label: t('SETTING.IS_ACTIVE') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadControlModes() {
  listControlModes()
    .then((response) => {
      controlmodes.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function addControlMode() {
  modal.value = { operation: 'add', controlmode: null };
}

function editControlMode(row) {
  modal.value = { operation: 'edit', controlmode: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(controlmode) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('COMMON.CONTROL_MODE');
  const request = isEdit ? updateControlModeApi(controlmode) : createControlModeApi(controlmode);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadControlModes();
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
  const template = t('COMMON.CONTROL_MODE');
  deleteControlModeApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadControlModes();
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

// legacy exportControlMode: GET the export object, then open the shared dialog
function exportControlMode(row) {
  exportControlModeApi(row)
    .then((response) => {
      if (response.status === 200) {
        exportData.value = JSON.stringify(response.data);
      } else {
        exportData.value = null;
      }
    })
    .catch((err) => {
      exportData.value = null;
      notifyLoadError(err);
    });
}

function openImport() {
  importing.value = true;
}

// JsonImportModal already parsed the text; post the bare object (no envelope).
function onImportSubmit(parsed) {
  importing.value = false;
  const template = t('COMMON.CONTROL_MODE');
  importControlMode(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadControlModes();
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

function cloneControlMode(row) {
  const template = t('COMMON.CONTROL_MODE');
  cloneControlModeApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadControlModes();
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
  loadControlModes();
});
</script>
