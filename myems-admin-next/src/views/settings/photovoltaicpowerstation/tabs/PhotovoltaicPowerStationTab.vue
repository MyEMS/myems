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
        {{ t('SETTING.ADD_PHOTOVOLTAIC_POWER_STATION') }}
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
      :rows="photovoltaicpowerstations"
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

    <PhotovoltaicPowerStationModal
      v-if="modal"
      :operation="modal.operation"
      :photovoltaicpowerstation="modal.photovoltaicpowerstation"
      :contacts="contacts"
      :costcenters="costcenters"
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
      :import-template-hint="t('SETTING.IMPORT_PHOTOVOLTAIC_POWER_STATION_FORMAT_HINT')"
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
import PhotovoltaicPowerStationModal from '@/components/modals/PhotovoltaicPowerStationModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listContacts } from '@/api/contact';
import { listCostCenters } from '@/api/costcenter';
import { listSvgs } from '@/api/svg';
import {
  listPhotovoltaicPowerStations,
  searchPhotovoltaicPowerStations as searchStationsApi,
  createPhotovoltaicPowerStation,
  updatePhotovoltaicPowerStation,
  deletePhotovoltaicPowerStation as deleteStationApi,
  exportPhotovoltaicPowerStation as exportStationApi,
  importPhotovoltaicPowerStation,
  clonePhotovoltaicPowerStation as cloneStationApi
} from '@/api/photovoltaicpowerstation';

// Photovoltaic power station list tab, a port of
// photovoltaicpowerstation.html (first uib-tab) +
// PhotovoltaicPowerStationController: a 7-column table with add / import on top
// and a 300ms debounced keyup search (GET /photovoltaicpowerstations?q=); row
// actions are edit / delete / export / clone. The dialog needs the contact,
// cost center and svg (Quickmode) dropdown lists, loaded with the list like
// the legacy controller (no points list: the photovoltaic dialog has no data
// point selects). Every CRUD emits "changed" so the bind / sub-device tabs
// re-read their station selectors (legacy
// handleEmitPhotovoltaicPowerStationChanged broadcast).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const photovoltaicpowerstations = ref([]);
const contacts = ref([]);
const costcenters = ref([]);
const svgs = ref([]);
const modal = ref(null); // { operation, photovoltaicpowerstation }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);
const searchKeyword = ref('');

// Legacy import_template sample (importPhotovoltaicPowerStation in
// photovoltaicpowerstation.controller.js), kept verbatim (including the
// phase_of_lifecycle "Operating" value that the dialog dropdown never uses).
const importTemplate = JSON.stringify(
  {
    name: 'Photovoltaic Power Station Name',
    station_code: 'PV0001',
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
    description: 'Photovoltaic power station description'
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'address', label: t('PHOTOVOLTAIC_POWER_STATION.ADDRESS') },
  { key: 'rated_capacity', label: t('PHOTOVOLTAIC_POWER_STATION.RATED_CAPACITY') + '(kWh)' },
  { key: 'rated_power', label: t('PHOTOVOLTAIC_POWER_STATION.RATED_POWER') + '(kWp)' },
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
  listPhotovoltaicPowerStations()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      photovoltaicpowerstations.value = response.status === 200 ? response.data : [];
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

function loadSVGs() {
  listSvgs()
    .then((response) => {
      svgs.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

// Legacy searchPhotovoltaicPowerStations: 300ms debounce; empty keyword lists all.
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
        photovoltaicpowerstations.value = response.status === 200 ? response.data : [];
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
  modal.value = { operation: 'add', photovoltaicpowerstation: null };
}

function editStation(row) {
  modal.value = { operation: 'edit', photovoltaicpowerstation: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses); the
// parent maps the nested ids (cost_center_id / contact_id / svg_id) and the
// API expects numbers for the coordinate / capacity / power fields.
function onModalSave(station) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const payload = {
    ...station,
    cost_center_id: station.cost_center.id,
    contact_id: station.contact.id,
    svg_id: station.svg.id,
    latitude: Number(station.latitude),
    longitude: Number(station.longitude),
    rated_capacity: Number(station.rated_capacity),
    rated_power: Number(station.rated_power)
  };
  const template = t('COMMON.PHOTOVOLTAIC_POWER_STATION');
  const request = isEdit ? updatePhotovoltaicPowerStation(payload) : createPhotovoltaicPowerStation(payload);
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
  const template = t('COMMON.PHOTOVOLTAIC_POWER_STATION');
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
  const template = t('COMMON.PHOTOVOLTAIC_POWER_STATION');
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
  const template = t('COMMON.PHOTOVOLTAIC_POWER_STATION');
  importPhotovoltaicPowerStation(importdata)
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
  loadSVGs();
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});
</script>
