<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.COMBINED_EQUIPMENT_DESCRIPTION')"
      :more-text="t('SETTING.COMBINED_EQUIPMENT_DESCRIPTION_MORE')"
    />
    <div class="row mb-3">
      <div class="col-md-3">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addCombinedEquipment"
        >
          <i class="fa fa-plus-circle" />
          {{ t('COMBINED_EQUIPMENT.ADD_COMBINED_EQUIPMENT') }}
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
          @input="searchCombinedEquipments"
        >
      </div>
    </div>
    <DataTable
      :columns="columns"
      :rows="combinedequipments"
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
          @click.prevent="editCombinedEquipment(row)"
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
          @click.prevent="exportCombinedEquipment(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneCombinedEquipment(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <CombinedEquipmentModal
      v-if="modal"
      :operation="modal.operation"
      :combined-equipment="modal.combinedEquipment"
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
      :description="t('SETTING.IMPORT_COMBINED_EQUIPMENT_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_COMBINED_EQUIPMENT_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_COMBINED_EQUIPMENT_FORMAT_HINT')"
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
import CombinedEquipmentModal from '@/components/modals/CombinedEquipmentModal.vue';
import { useToaster } from '@/composables/useToaster';
import { useSettingsStore } from '@/stores/settings';
import { listSvgs } from '@/api/svg';
import {
  listCombinedEquipments,
  searchCombinedEquipments as searchCombinedEquipmentsApi,
  createCombinedEquipment,
  updateCombinedEquipment,
  deleteCombinedEquipment,
  exportCombinedEquipment as exportCombinedEquipmentApi,
  importCombinedEquipment,
  cloneCombinedEquipment as cloneCombinedEquipmentApi
} from '@/api/combinedequipment';

// Combined equipment list tab, a port of combinedequipment.html (first
// uib-tab) + CombinedEquipmentController. Search is debounced 300ms; CRUD,
// JSON import, export and clone mirror the legacy toasts and reset the
// parent selection through emit("changed") (legacy
// handleEmitCombinedEquipmentChanged broadcast).
// The cost center list comes from the shared settings store (legacy
// getAllCostCenters); SVGs are read with the Quickmode header (legacy
// getAllSVGs).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();
const settings = useSettingsStore();

const combinedequipments = ref([]);
const svgs = ref([]);
const searchKeyword = ref('');

const modal = ref(null); // { operation, combinedEquipment }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);

// Legacy import_template sample (importCombinedEquipment in
// combinedequipment.controller.js), kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Combined Equipment Name',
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
    description: 'Combined equipment description',
    equipments: [],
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

function reloadCombinedEquipmentsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchCombinedEquipments();
    return;
  }
  loadCombinedEquipments();
}

function loadCombinedEquipments() {
  const requestSeq = listGate.next();
  listCombinedEquipments()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      combinedequipments.value = response.status === 200 ? response.data : [];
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
function searchCombinedEquipments() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword) {
      reloadCombinedEquipmentsList();
      return;
    }
    const requestSeq = listGate.next();
    searchCombinedEquipmentsApi(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        combinedequipments.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addCombinedEquipment() {
  modal.value = { operation: 'add', combinedEquipment: null };
}

function editCombinedEquipment(row) {
  modal.value = { operation: 'edit', combinedEquipment: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(combinedEquipment) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('COMMON.COMBINED_EQUIPMENT');
  const request = isEdit
    ? updateCombinedEquipment(combinedEquipment)
    : createCombinedEquipment(combinedEquipment);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadCombinedEquipmentsList();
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
  const template = t('COMMON.COMBINED_EQUIPMENT');
  deleteCombinedEquipment(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadCombinedEquipmentsList();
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

// legacy exportCombinedEquipment: GET the export object, then open the shared
// dialog
function exportCombinedEquipment(row) {
  exportCombinedEquipmentApi(row)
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
  const template = t('COMMON.COMBINED_EQUIPMENT');
  importCombinedEquipment(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadCombinedEquipmentsList();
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

function cloneCombinedEquipment(row) {
  const template = t('COMMON.COMBINED_EQUIPMENT');
  cloneCombinedEquipmentApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadCombinedEquipmentsList();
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
  loadCombinedEquipments();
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
