<template>
  <div class="panel-body">
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      @click.prevent="addVirtualPowerPlant"
    >
      <i class="fa fa-plus-circle" />
      {{ t('SETTING.ADD_VIRTUAL_POWER_PLANT') }}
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
      :rows="virtualpowerplants"
    >
      <template #cell-cost_center="{ row }">
        {{ row.cost_center ? row.cost_center.name : '' }}
      </template>
      <template #cell-balancing_price_point="{ row }">
        {{ row.balancing_price_point ? row.balancing_price_point.name : '' }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editVirtualPowerPlant(row)"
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
          @click.prevent="exportVirtualPowerPlant(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneVirtualPowerPlant(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <VirtualPowerPlantModal
      v-if="modal"
      :operation="modal.operation"
      :virtualpowerplant="modal.virtualpowerplant"
      :costcenters="costcenters"
      :points="points"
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
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_VIRTUAL_POWER_PLANT_FORMAT_HINT')"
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
import VirtualPowerPlantModal from '@/components/modals/VirtualPowerPlantModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listCostCenters } from '@/api/costcenter';
import { listPoints } from '@/api/point';
import { listSvgs } from '@/api/svg';
import {
  listVirtualPowerPlants,
  createVirtualPowerPlant,
  updateVirtualPowerPlant,
  deleteVirtualPowerPlant as deleteVirtualPowerPlantApi,
  exportVirtualPowerPlant as exportVirtualPowerPlantApi,
  importVirtualPowerPlant,
  cloneVirtualPowerPlant as cloneVirtualPowerPlantApi
} from '@/api/virtualpowerplant';

// Virtual power plant list tab, a port of virtualpowerplant.html (first
// uib-tab) + VirtualPowerPlantController: a 6-column table with add / import on
// top and edit / delete / export / clone per row. The legacy tab has no search
// box (the searchVirtualPowerPlants service function is never wired) and no
// alert description block, so neither is ported. The dialog needs the cost
// center, point and svg (Quickmode) dropdown lists, loaded with the list like
// the legacy controller. Every CRUD emits "changed" so the bind tab re-reads
// its virtual power plant selector (legacy handleEmitVirtualPowerPlantChanged).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const virtualpowerplants = ref([]);
const costcenters = ref([]);
const points = ref([]);
const svgs = ref([]);
const modal = ref(null); // { operation, virtualpowerplant }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);

// Legacy import_template sample (importVirtualPowerPlant in
// virtualpowerplant.controller.js), kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Virtual Power Plant Name',
    cost_center: { id: 1 },
    balancing_price_point: { id: 1 },
    svg: { id: 1 },
    description: 'Virtual power plant description'
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'cost_center', label: t('SETTING.COSTCENTER') },
  { key: 'balancing_price_point', label: t('VIRTUAL_POWER_PLANT.BALANCING_PRICE_POINT') },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadVirtualPowerPlants() {
  listVirtualPowerPlants()
    .then((response) => {
      virtualpowerplants.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadCostCenters() {
  listCostCenters()
    .then((response) => {
      costcenters.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadPoints() {
  listPoints()
    .then((response) => {
      points.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadSVGs() {
  listSvgs()
    .then((response) => {
      svgs.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function addVirtualPowerPlant() {
  modal.value = { operation: 'add', virtualpowerplant: null };
}

function editVirtualPowerPlant(row) {
  modal.value = { operation: 'edit', virtualpowerplant: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses); the
// parent maps the nested ids (cost_center_id / balancing_price_point_id /
// svg_id).
function onModalSave(virtualpowerplant) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const payload = {
    ...virtualpowerplant,
    cost_center_id: virtualpowerplant.cost_center.id,
    balancing_price_point_id: virtualpowerplant.balancing_price_point.id,
    svg_id: virtualpowerplant.svg.id
  };
  const template = t('COMMON.VIRTUAL_POWER_PLANT');
  const request = isEdit ? updateVirtualPowerPlant(payload) : createVirtualPowerPlant(payload);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadVirtualPowerPlants();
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
  const template = t('COMMON.VIRTUAL_POWER_PLANT');
  deleteVirtualPowerPlantApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadVirtualPowerPlants();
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

function exportVirtualPowerPlant(row) {
  exportVirtualPowerPlantApi(row.id)
    .then((response) => {
      exportData.value = response.status === 200 ? JSON.stringify(response.data) : null;
    })
    .catch((err) => {
      exportData.value = null;
      notifyLoadError(err);
    });
}

function cloneVirtualPowerPlant(row) {
  const template = t('COMMON.VIRTUAL_POWER_PLANT');
  cloneVirtualPowerPlantApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadVirtualPowerPlants();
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

function openImport() {
  importing.value = true;
}

function onImportSubmit(importdata) {
  importing.value = false;
  const template = t('COMMON.VIRTUAL_POWER_PLANT');
  importVirtualPowerPlant(importdata)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadVirtualPowerPlants();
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
  loadVirtualPowerPlants();
  loadCostCenters();
  loadPoints();
  loadSVGs();
});
</script>
