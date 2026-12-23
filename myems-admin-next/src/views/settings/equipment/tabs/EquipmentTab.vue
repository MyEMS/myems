<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.EQUIPMENT_DESCRIPTION')"
      :more-text="t('SETTING.EQUIPMENT_DESCRIPTION_MORE')"
    />
    <div class="row mb-3">
      <div class="col-md-3">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addEquipment"
        >
          <i class="fa fa-plus-circle" />
          {{ t('EQUIPMENT.ADD_EQUIPMENT') }}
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
          @input="searchEquipments"
        >
      </div>
    </div>
    <DataTable
      :columns="columns"
      :rows="equipments"
    >
      <template #cell-is_input_counted="{ row }">
        {{ row.is_input_counted === false ? t('SETTING.NO') : t('SETTING.YES') }}
      </template>
      <template #cell-is_output_counted="{ row }">
        {{ row.is_output_counted === false ? t('SETTING.NO') : t('SETTING.YES') }}
      </template>
      <template #cell-is_enabled="{ row }">
        {{ row.is_enabled === false ? t('SETTING.NO') : t('SETTING.YES') }}
      </template>
      <template #cell-description="{ row }">
        {{ row.description }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editEquipment(row)"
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
          @click.prevent="exportEquipment(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneEquipment(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <EquipmentModal
      v-if="modal"
      :operation="modal.operation"
      :equipment="modal.equipment"
      :cost-centers="settings.costcenters"
      :svgs="svgs"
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
      :description="t('SETTING.IMPORT_EQUIPMENT_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_EQUIPMENT_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_EQUIPMENT_FORMAT_HINT')"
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
import EquipmentModal from '@/components/modals/EquipmentModal.vue';
import { useToaster } from '@/composables/useToaster';
import { useSettingsStore } from '@/stores/settings';
import { listSvgs } from '@/api/svg';
import {
  listEquipments,
  searchEquipments as searchEquipmentsApi,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  exportEquipment as exportEquipmentApi,
  importEquipment,
  cloneEquipment as cloneEquipmentApi
} from '@/api/equipment';

// Equipment list tab, a port of equipment.html (first uib-tab) +
// EquipmentController. Search is debounced 300ms; CRUD, JSON import, export
// and clone mirror the legacy toasts and reset the parent selection through
// emit("changed") (legacy handleEmitEquipmentChanged broadcast).
// The cost center list comes from the shared settings store (legacy
// getAllCostCenters); SVGs are read with the Quickmode header (legacy
// getAllSVGs).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();
const settings = useSettingsStore();

const equipments = ref([]);
const svgs = ref([]);
const searchKeyword = ref('');

const modal = ref(null); // { operation, equipment }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);

// Legacy import_template sample (importEquipment in equipment.controller.js),
// kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Equipment Name',
    is_input_counted: true,
    is_output_counted: false,
    is_enabled: true,
    cost_center: {
      id: 1
    },
    efficiency_indicator: 0.9,
    svg: {
      id: null
    },
    camera_url: '',
    description: 'Equipment description',
    commands: [],
    meters: [],
    offline_meters: [],
    virtual_meters: [],
    parameters: []
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'is_input_counted', label: t('SETTING.IS_INPUT_COUNTED') },
  { key: 'is_output_counted', label: t('SETTING.IS_OUTPUT_COUNTED') },
  { key: 'is_enabled', label: t('SETTING.IS_ENABLED') },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

const listGate = createLatestGate();

function reloadEquipmentsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchEquipments();
    return;
  }
  loadEquipments();
}

function loadEquipments() {
  const requestSeq = listGate.next();
  listEquipments()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      equipments.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

function loadSvgs() {
  listSvgs()
    .then((response) => {
      svgs.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

let searchTimer = null;
function searchEquipments() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword) {
      reloadEquipmentsList();
      return;
    }
    const requestSeq = listGate.next();
    searchEquipmentsApi(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        equipments.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addEquipment() {
  modal.value = { operation: 'add', equipment: null };
}

function editEquipment(row) {
  modal.value = { operation: 'edit', equipment: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(equipment) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('COMMON.EQUIPMENT');
  const request = isEdit ? updateEquipment(equipment) : createEquipment(equipment);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadEquipmentsList();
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
  const template = t('COMMON.EQUIPMENT');
  deleteEquipment(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadEquipmentsList();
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

// legacy exportEquipment: GET the export object, then open the shared dialog
function exportEquipment(row) {
  exportEquipmentApi(row)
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
  const template = t('COMMON.EQUIPMENT');
  importEquipment(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadEquipmentsList();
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

function cloneEquipment(row) {
  const template = t('COMMON.EQUIPMENT');
  cloneEquipmentApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadEquipmentsList();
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
  loadEquipments();
  loadSvgs();
  // shared settings lists (plan section 13.2): cost centers
  settings.loadCostCenters();
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});
</script>
