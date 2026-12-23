<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.METER_DESCRIPTION')"
      :more-text="t('SETTING.METER_DESCRIPTION_MORE')"
    />
    <div class="row mb-3">
      <div class="col-md-3">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addMeter"
        >
          <i class="fa fa-plus-circle" />
          {{ t('SETTING.ADD_METER') }}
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
          @input="searchMeters"
        >
      </div>
    </div>
    <DataTable
      :columns="columns"
      :rows="meters"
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
      <template #cell-master_meter="{ row }">
        {{ row.master_meter ? row.master_meter.name : '' }}
      </template>
      <template #cell-description="{ row }">
        {{ row.description }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editMeter(row)"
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
          @click.prevent="exportMeter(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneMeter(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <MeterModal
      v-if="modal"
      :operation="modal.operation"
      :meter="modal.meter"
      :categories="settings.categories"
      :cost-centers="settings.costcenters"
      :energy-items="energyItems"
      :parent-meters="parentMeters"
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
      :description="t('SETTING.IMPORT_METER_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_METER_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_METER_FORMAT_HINT')"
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
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import JsonExportModal from '@/components/JsonExportModal.vue';
import JsonImportModal from '@/components/JsonImportModal.vue';
import MeterModal from '@/components/modals/MeterModal.vue';
import { useToaster } from '@/composables/useToaster';
import { createLatestGate, notifyLoadError, reloadKeepingSearch } from '@/utils/listLoad';
import { useSettingsStore } from '@/stores/settings';
import { listEnergyItems } from '@/api/energyitem';
import {
  listMeters,
  searchMeters as searchMetersApi,
  createMeter,
  updateMeter,
  deleteMeter,
  exportMeter as exportMeterApi,
  importMeter,
  cloneMeter as cloneMeterApi
} from '@/api/meter';

// Meter list tab, a port of meter.html (first uib-tab) + MeterController
// (the non-tree instance). Search is debounced 300ms; CRUD, JSON import,
// export and clone mirror the legacy toasts and reset the parent selection
// through emit("changed") (legacy handleEmitMeterChanged broadcast).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();
const settings = useSettingsStore();

const meters = ref([]);
const parentMeters = ref([]);
const energyItems = ref([]);
const searchKeyword = ref('');

const modal = ref(null); // { operation, meter }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);

// Legacy import_template sample (importMeter in meter.controller.js),
// kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Meter Name',
    energy_category: {
      id: 1
    },
    is_counted: true,
    is_enabled: true,
    hourly_low_limit: 0,
    hourly_high_limit: 999999,
    cost_center: {
      id: 1
    },
    energy_item: {
      id: 1
    },
    master_meter: null,
    description: 'Meter description',
    points: []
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
  { key: 'master_meter', label: t('METER.MASTER_METER') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

const metersGate = createLatestGate();

function loadMeters() {
  const requestSeq = metersGate.next();
  listMeters()
    .then((response) => {
      if (!metersGate.isCurrent(requestSeq)) {
        return;
      }
      meters.value = response.status === 200 ? response.data : [];
      parentMeters.value = meters.value;
    })
    .catch((err) => {
      if (!metersGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

function loadParentMeters() {
  listMeters()
    .then((response) => {
      parentMeters.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function reloadMeterList() {
  reloadKeepingSearch(searchKeyword.value, loadMeters, (keyword) => {
    const requestSeq = metersGate.next();
    searchMetersApi(keyword)
      .then((response) => {
        if (!metersGate.isCurrent(requestSeq)) {
          return;
        }
        meters.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!metersGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  });
  loadParentMeters();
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
function searchMeters() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword) {
      loadMeters();
      return;
    }
    const requestSeq = metersGate.next();
    searchMetersApi(keyword)
      .then((response) => {
        if (!metersGate.isCurrent(requestSeq)) {
          return;
        }
        meters.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!metersGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addMeter() {
  modal.value = { operation: 'add', meter: null };
}

function editMeter(row) {
  modal.value = { operation: 'edit', meter: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(meter) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('SETTING.METER');
  const request = isEdit ? updateMeter(meter) : createMeter(meter);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadMeterList();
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
  const template = t('SETTING.METER');
  deleteMeter(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadMeterList();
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

// legacy exportMeter: GET the export object, then open the shared dialog
function exportMeter(row) {
  exportMeterApi(row)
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
  const template = t('SETTING.METER');
  importMeter(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadMeterList();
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

function cloneMeter(row) {
  const template = t('SETTING.METER');
  cloneMeterApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadMeterList();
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
  loadMeters();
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
