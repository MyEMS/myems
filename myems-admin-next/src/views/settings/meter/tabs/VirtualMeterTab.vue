<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.VIRTUAL_METER_DESCRIPTION')"
      :more-text="t('SETTING.VIRTUAL_METER_DESCRIPTION_MORE')"
    />
    <div class="row mb-3">
      <div class="col-md-3">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addVirtualMeter"
        >
          <i class="fa fa-plus-circle" />
          {{ t('SETTING.ADD_VIRTUAL_METER') }}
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
          @input="searchVirtualMeters"
        >
      </div>
    </div>
    <DataTable
      :columns="columns"
      :rows="virtualmeters"
    >
      <template #cell-energy_category="{ row }">
        {{ row.energy_category ? row.energy_category.name : '' }}
      </template>
      <template #cell-energy_item="{ row }">
        {{ row.energy_item ? row.energy_item.name : '' }}
      </template>
      <template #cell-is_counted="{ row }">
        {{ row.is_counted === false ? t('SETTING.NO') : t('SETTING.YES') }}
      </template>
      <template #cell-is_enabled="{ row }">
        {{ row.is_enabled === false ? t('SETTING.NO') : t('SETTING.YES') }}
      </template>
      <template #cell-cost_center="{ row }">
        {{ row.cost_center ? row.cost_center.name : '' }}
      </template>
      <template #cell-description="{ row }">
        {{ row.description }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editVirtualMeter(row)"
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
          @click.prevent="exportVirtualMeter(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneVirtualMeter(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <VirtualMeterModal
      v-if="modal"
      :operation="modal.operation"
      :virtual-meter="modal.virtualMeter"
      :categories="settings.categories"
      :cost-centers="settings.costcenters"
      :energy-items="energyItems"
      :meters="meters"
      :virtual-meters="virtualmeters"
      :offline-meters="offlineMeters"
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
      :description="t('SETTING.IMPORT_VIRTUAL_METER_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_VIRTUAL_METER_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_VIRTUAL_METER_FORMAT_HINT')"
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
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import JsonExportModal from '@/components/JsonExportModal.vue';
import JsonImportModal from '@/components/JsonImportModal.vue';
import VirtualMeterModal from '@/components/modals/VirtualMeterModal.vue';
import { useToaster } from '@/composables/useToaster';
import { useSettingsStore } from '@/stores/settings';
import { listEnergyItems } from '@/api/energyitem';
import {
  listMeters,
  listOfflineMeters,
  listVirtualMeters,
  searchVirtualMeters as searchVirtualMetersApi,
  createVirtualMeter,
  updateVirtualMeter,
  deleteVirtualMeter,
  exportVirtualMeter as exportVirtualMeterApi,
  importVirtualMeter,
  cloneVirtualMeter as cloneVirtualMeterApi
} from '@/api/meter';

// Virtual meter tab, a port of meter.html (fourth uib-tab) +
// VirtualMeterController. The dialog variable pool merges meters, virtual
// meters and offline meters, so the tab keeps all three lists and reloads
// meters / offline meters when the other tabs broadcast a change
// (handleBroadcastMeterChanged / handleBroadcastOfflineMeterChanged).

const props = defineProps({
  meterVersion: { type: Number, default: 0 },
  offlineMeterVersion: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();
const settings = useSettingsStore();

const virtualmeters = ref([]);
const meters = ref([]);
const offlineMeters = ref([]);
const energyItems = ref([]);
const searchKeyword = ref('');

const modal = ref(null); // { operation, virtualMeter }
const deleting = ref(null);
const exportData = ref(null);
const importing = ref(false);

// Legacy import_template sample (importVirtualMeter in
// virtualmeter.controller.js), kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Virtual Meter Name',
    energy_category: {
      id: 1
    },
    is_counted: true,
    is_enabled: true,
    cost_center: {
      id: 1
    },
    energy_item: {
      id: 1
    },
    description: 'Virtual meter description',
    expression: {
      equation: 'x1 + x2',
      variables: [
        {
          name: 'x1',
          meter_type: 'meter',
          meter_id: 1
        }
      ]
    }
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'energy_category', label: t('SETTING.CATEGORY') },
  { key: 'energy_item', label: t('SETTING.ENERGY_ITEM') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'is_counted', label: t('SETTING.IS_INPUT_COUNTED') },
  { key: 'is_enabled', label: t('SETTING.IS_ENABLED') },
  { key: 'cost_center', label: t('SETTING.COSTCENTER') },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

const listGate = createLatestGate();

function reloadVirtualMetersList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchVirtualMeters();
    return;
  }
  loadVirtualMeters();
}

function loadVirtualMeters() {
  const requestSeq = listGate.next();
  listVirtualMeters()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      virtualmeters.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

function loadMeters() {
  listMeters()
    .then((response) => {
      meters.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadOfflineMeters() {
  listOfflineMeters()
    .then((response) => {
      offlineMeters.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadEnergyItems() {
  listEnergyItems()
    .then((response) => {
      energyItems.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

let searchTimer = null;
function searchVirtualMeters() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword) {
      reloadVirtualMetersList();
      return;
    }
    const requestSeq = listGate.next();
    searchVirtualMetersApi(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        virtualmeters.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addVirtualMeter() {
  modal.value = { operation: 'add', virtualMeter: null };
}

function editVirtualMeter(row) {
  modal.value = { operation: 'edit', virtualMeter: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(virtualMeter) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('SETTING.VIRTUAL_METER');
  const request = isEdit ? updateVirtualMeter(virtualMeter) : createVirtualMeter(virtualMeter);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadVirtualMetersList();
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
  const template = t('SETTING.VIRTUAL_METER');
  deleteVirtualMeter(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadVirtualMetersList();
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

// legacy exportVirtualMeter: GET the export object, then open the dialog
function exportVirtualMeter(row) {
  exportVirtualMeterApi(row)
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
  const template = t('SETTING.VIRTUAL_METER');
  importVirtualMeter(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadVirtualMetersList();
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

function cloneVirtualMeter(row) {
  const template = t('SETTING.VIRTUAL_METER');
  cloneVirtualMeterApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadVirtualMetersList();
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

// legacy handleBroadcastMeterChanged: refresh the variable source list
watch(
  () => props.meterVersion,
  () => {
    loadMeters();
  }
);

// legacy handleBroadcastOfflineMeterChanged
watch(
  () => props.offlineMeterVersion,
  () => {
    loadOfflineMeters();
  }
);

onMounted(() => {
  loadVirtualMeters();
  loadMeters();
  loadOfflineMeters();
  loadEnergyItems();
  // shared settings lists (plan section 13.2): categories and cost centers
  settings.loadCategories();
  settings.loadCostCenters();
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});
</script>
