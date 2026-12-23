<template>
  <div class="panel-body">
    <div class="col-md-3">
      <a
        v-write
        class="btn btn-primary btn-rounded btn-outline"
        href="#"
        @click.prevent="addStation"
      >
        <i class="fa fa-plus-circle" />
        {{ t('SETTING.ADD_ENERGY_STORAGE_POWER_STATION') }}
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
    </div>
    <div class="col-md-9">
      <input
        v-model="searchKeyword"
        type="text"
        class="form-control m-b-xs"
        :placeholder="t('SETTING.SEARCH')"
        @input="searchStations"
      >
    </div>
    <br>
    <br>
    <DataTable
      :columns="columns"
      :rows="energystoragepowerstations"
    >
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editStation(row)"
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
          @click.prevent="exportStation(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneStation(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <EnergyStoragePowerStationModal
      v-if="modal"
      :operation="modal.operation"
      :energystoragepowerstation="modal.energystoragepowerstation"
      :contacts="contacts"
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
      :import-template-hint="t('SETTING.IMPORT_ENERGY_STORAGE_POWER_STATION_FORMAT_HINT')"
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
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import JsonExportModal from '@/components/JsonExportModal.vue';
import JsonImportModal from '@/components/JsonImportModal.vue';
import EnergyStoragePowerStationModal from '@/components/modals/EnergyStoragePowerStationModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listContacts } from '@/api/contact';
import { listCostCenters } from '@/api/costcenter';
import { listPoints } from '@/api/point';
import { listSvgs } from '@/api/svg';
import {
  listEnergyStoragePowerStations,
  searchEnergyStoragePowerStations as searchStationsApi,
  createEnergyStoragePowerStation,
  updateEnergyStoragePowerStation,
  deleteEnergyStoragePowerStation as deleteStationApi,
  exportEnergyStoragePowerStation as exportStationApi,
  importEnergyStoragePowerStation,
  cloneEnergyStoragePowerStation as cloneStationApi
} from '@/api/energystoragepowerstation';

// Energy storage power station list tab, a port of
// energystoragepowerstation.html (first uib-tab) +
// EnergyStoragePowerStationController: a 7-column table with add / import on top
// and a 300ms debounced keyup search (GET /energystoragepowerstations?q=); row
// actions are edit / delete / export / clone. The dialog needs the contact, cost
// center, point and svg (Quickmode) dropdown lists, loaded with the list like the
// legacy controller. Every CRUD emits "changed" so the bind tabs re-read their
// station selectors (legacy handleEmitEnergyStoragePowerStationChanged broadcast).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const energystoragepowerstations = ref([]);
const contacts = ref([]);
const costcenters = ref([]);
const points = ref([]);
const svgs = ref([]);
const modal = ref(null); // { operation, energystoragepowerstation }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);
const searchKeyword = ref('');

// Legacy import_template sample (importEnergyStoragePowerStation in
// energystoragepowerstation.controller.js), kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Energy Storage Power Station Name',
    address: 'Station address',
    latitude: 39.9,
    longitude: 116.4,
    rated_capacity: 1000,
    rated_power: 1000,
    contact: {
      id: 1
    },
    cost_center: {
      id: 1
    },
    svg: {
      id: 1
    },
    is_cost_data_displayed: true,
    phase_of_lifecycle: 'Operating',
    commissioning_date: '2026-01-01',
    svg2: {
      id: null
    },
    svg3: {
      id: null
    },
    svg4: {
      id: null
    },
    svg5: {
      id: null
    },
    description: 'Energy storage power station description'
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'address', label: t('ENERGY_STORAGE_POWER_STATION.ADDRESS') },
  { key: 'rated_capacity', label: t('ENERGY_STORAGE_POWER_STATION.RATED_CAPACITY') + '(kWh)' },
  { key: 'rated_power', label: t('ENERGY_STORAGE_POWER_STATION.RATED_POWER') + '(kW)' },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

let searchTimer = null;

const listGate = createLatestGate();

function reloadStationsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchStations();
    return;
  }
  loadStations();
}

function loadStations() {
  const requestSeq = listGate.next();
  listEnergyStoragePowerStations()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      energystoragepowerstations.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

function loadContacts() {
  listContacts()
    .then((response) => {
      contacts.value = response.status === 200 ? response.data : [];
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

// Legacy searchEnergystoragepowerstations: 300ms debounce; empty keyword lists all.
function searchStations() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = setTimeout(() => {
    const keyword = searchKeyword.value.trim();
    if (!keyword) {
      reloadStationsList();
      return;
    }
    const requestSeq = listGate.next();
    searchStationsApi(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        energystoragepowerstations.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addStation() {
  modal.value = { operation: 'add', energystoragepowerstation: null };
}

function editStation(row) {
  modal.value = { operation: 'edit', energystoragepowerstation: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses); the
// parent maps the nested ids (cost_center_id / contact_id / svg_id and the
// optional svg2..5_id / longitude_point_id / latitude_point_id).
function onModalSave(station) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const payload = {
    ...station,
    cost_center_id: station.cost_center.id,
    contact_id: station.contact.id,
    svg_id: station.svg.id,
    longitude_point_id: station.longitude_point && station.longitude_point.id ? station.longitude_point.id : undefined,
    latitude_point_id: station.latitude_point && station.latitude_point.id ? station.latitude_point.id : undefined,
    svg2_id: station.svg2 && station.svg2.id ? station.svg2.id : undefined,
    svg3_id: station.svg3 && station.svg3.id ? station.svg3.id : undefined,
    svg4_id: station.svg4 && station.svg4.id ? station.svg4.id : undefined,
    svg5_id: station.svg5 && station.svg5.id ? station.svg5.id : undefined,
    latitude: Number(station.latitude),
    longitude: Number(station.longitude),
    rated_capacity: Number(station.rated_capacity),
    rated_power: Number(station.rated_power)
  };
  const template = t('COMMON.ENERGY_STORAGE_POWER_STATION');
  const request = isEdit ? updateEnergyStoragePowerStation(payload) : createEnergyStoragePowerStation(payload);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadStationsList();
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
  const template = t('COMMON.ENERGY_STORAGE_POWER_STATION');
  deleteStationApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadStationsList();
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

function exportStation(row) {
  exportStationApi(row.id)
    .then((response) => {
      exportData.value = response.status === 200 ? JSON.stringify(response.data) : null;
    })
    .catch((err) => {
      exportData.value = null;
      notifyLoadError(err);
    });
}

function cloneStation(row) {
  const template = t('COMMON.ENERGY_STORAGE_POWER_STATION');
  cloneStationApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadStationsList();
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
  const template = t('COMMON.ENERGY_STORAGE_POWER_STATION');
  importEnergyStoragePowerStation(importdata)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadStationsList();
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
  loadStations();
  loadContacts();
  loadCostCenters();
  loadPoints();
  loadSVGs();
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});
</script>
