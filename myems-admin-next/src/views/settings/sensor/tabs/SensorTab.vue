<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.SENSOR_DESCRIPTION')"
      :more-text="t('SETTING.SENSOR_DESCRIPTION_MORE')"
    />
    <div class="row mb-3">
      <div class="col-md-3">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addSensor"
        >
          <i class="fa fa-plus-circle" />
          {{ t('SENSOR.ADD_SENSOR') }}
        </a>
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="importing = true"
        >
          <i class="fa fa-plus-circle" />
          {{ t('SETTING.IMPORT') }}
        </a>
      </div>
      <div class="col-md-9">
        <input
          v-model="searchKeyword"
          type="text"
          class="form-control m-b-xs"
          :placeholder="t('SETTING.SEARCH')"
          @input="searchSensors"
        >
      </div>
    </div>
    <DataTable
      :columns="columns"
      :rows="sensors"
    >
      <template #cell-description="{ row }">
        {{ row.description }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editSensor(row)"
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
          @click.prevent="exportSensor(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneSensor(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <SensorModal
      v-if="modal"
      :operation="modal.operation"
      :sensor="modal.sensor"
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
      :description="t('SETTING.IMPORT_SENSOR_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_SENSOR_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_SENSOR_FORMAT_HINT')"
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
import { createLatestGate, notifyLoadError } from '@/utils/listLoad';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import JsonExportModal from '@/components/JsonExportModal.vue';
import JsonImportModal from '@/components/JsonImportModal.vue';
import SensorModal from '@/components/modals/SensorModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listSensors,
  searchSensors as searchSensorsApi,
  createSensor,
  updateSensor,
  deleteSensor,
  exportSensor as exportSensorApi,
  importSensor,
  cloneSensor as cloneSensorApi
} from '@/api/sensor';

// Sensor list tab, a port of sensor.html (first uib-tab) + SensorController.
// Search is debounced 300ms; CRUD, JSON import, export and clone mirror the
// legacy toasts and reset the parent selection through emit("changed")
// (legacy handleEmitSensorChanged broadcast).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const sensors = ref([]);
const searchKeyword = ref('');

const modal = ref(null); // { operation, sensor }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);

// Legacy import_template sample (importSensor in sensor.controller.js),
// kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Sensor Name',
    description: 'Sensor description',
    points: []
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'description', label: t('SETTING.DESCRIPTION') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

const listGate = createLatestGate();

function reloadSensorsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchSensors();
    return;
  }
  loadSensors();
}

function loadSensors() {
  const requestSeq = listGate.next();
  listSensors()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      sensors.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

let searchTimer = null;
function searchSensors() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword) {
      reloadSensorsList();
      return;
    }
    const requestSeq = listGate.next();
    searchSensorsApi(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        sensors.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addSensor() {
  modal.value = { operation: 'add', sensor: null };
}

function editSensor(row) {
  modal.value = { operation: 'edit', sensor: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(sensor) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('COMMON.SENSOR');
  const request = isEdit ? updateSensor(sensor) : createSensor(sensor);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadSensorsList();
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
  const template = t('COMMON.SENSOR');
  deleteSensor(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadSensorsList();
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

// legacy exportSensor: GET the export object, then open the shared dialog
function exportSensor(row) {
  exportSensorApi(row)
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

// JsonImportModal already parsed the text; post the bare object (no envelope).
function onImportSubmit(parsed) {
  importing.value = false;
  const template = t('COMMON.SENSOR');
  importSensor(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadSensorsList();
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

function cloneSensor(row) {
  const template = t('COMMON.SENSOR');
  cloneSensorApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadSensorsList();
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
  loadSensors();
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});
</script>
