<template>
  <div class="panel-body">
    <div class="col-md-3">
      <a
        v-write
        class="btn btn-primary btn-rounded btn-outline"
        href="#"
        @click.prevent="addWindFarm"
      >
        <i class="fa fa-plus-circle" />
        {{ t('SETTING.ADD_WIND_FARM') }}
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
        @input="searchFarms"
      >
    </div>
    <br>
    <br>
    <DataTable
      :columns="columns"
      :rows="windfarms"
    >
      <template #cell-contact="{ row }">
        {{ row.contact && row.contact.name }}
      </template>
      <template #cell-costcenter="{ row }">
        {{ row.cost_center && row.cost_center.name }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editWindFarm(row)"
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
          @click.prevent="exportWindFarm(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneWindFarm(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <WindFarmModal
      v-if="modal"
      :operation="modal.operation"
      :windfarm="modal.windfarm"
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
      :import-template-hint="t('SETTING.IMPORT_WIND_FARM_FORMAT_HINT')"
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
import WindFarmModal from '@/components/modals/WindFarmModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listContacts } from '@/api/contact';
import { listCostCenters } from '@/api/costcenter';
import { listSvgs } from '@/api/svg';
import {
  listWindFarms,
  searchWindFarms as searchFarmsApi,
  createWindFarm,
  updateWindFarm,
  deleteWindFarm as deleteFarmApi,
  exportWindFarm as exportFarmApi,
  importWindFarm,
  cloneWindFarm as cloneFarmApi
} from '@/api/windfarm';

// Wind farm list tab, a port of windfarm.html (the single uib-tab) +
// WindFarmController: a 9-column table with add / import on top and a 300ms
// debounced keyup search (GET /windfarms?q=); row actions are edit / delete /
// export / clone. The dialog needs the contact, cost center and svg
// (Quickmode) dropdown lists, loaded with the list like the legacy controller.
// The legacy master only relays handleEmitWindFarmChanged back to this tab
// (no bind tabs exist), and the Vue CRUD handlers already reload the list, so
// no "changed" event leaves the tab.

const { t } = useI18n();
const toaster = useToaster();

const windfarms = ref([]);
const contacts = ref([]);
const costcenters = ref([]);
const svgs = ref([]);
const modal = ref(null); // { operation, windfarm }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);
const searchKeyword = ref('');

// Legacy import_template sample (importWindFarm in windfarm.controller.js),
// kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Wind Farm Name',
    address: 'Wind farm address',
    latitude: 39.9,
    longitude: 116.4,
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
    description: 'Wind farm description'
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'address', label: t('WIND_FARM.ADDRESS') },
  { key: 'latitude', label: t('WIND_FARM.LATITUDE') },
  { key: 'longitude', label: t('WIND_FARM.LONGITUDE') },
  { key: 'rated_power', label: t('WIND_FARM.RATED_POWER') + '(kW)' },
  { key: 'contact', label: t('SETTING.CONTACT') },
  { key: 'costcenter', label: t('SETTING.COSTCENTER') },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

let searchTimer = null;

const listGate = createLatestGate();

function reloadWindFarmsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchFarms();
    return;
  }
  loadWindFarms();
}

function loadWindFarms() {
  const requestSeq = listGate.next();
  listWindFarms()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      windfarms.value = response.status === 200 ? response.data : [];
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

// Legacy searchWindFarms: 300ms debounce; empty keyword lists all.
function searchFarms() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = setTimeout(() => {
    const keyword = searchKeyword.value.trim();
    if (!keyword) {
      reloadWindFarmsList();
      return;
    }
    const requestSeq = listGate.next();
    searchFarmsApi(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        windfarms.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addWindFarm() {
  modal.value = { operation: 'add', windfarm: null };
}

function editWindFarm(row) {
  modal.value = { operation: 'edit', windfarm: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses); the
// parent maps the nested ids (cost_center_id / contact_id / svg_id).
function onModalSave(farm) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const payload = {
    ...farm,
    cost_center_id: farm.cost_center.id,
    contact_id: farm.contact.id,
    svg_id: farm.svg.id,
    latitude: Number(farm.latitude),
    longitude: Number(farm.longitude),
    rated_power: Number(farm.rated_power)
  };
  const template = t('COMMON.WIND_FARM');
  const request = isEdit ? updateWindFarm(payload) : createWindFarm(payload);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadWindFarmsList();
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
  const template = t('COMMON.WIND_FARM');
  deleteFarmApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadWindFarmsList();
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

function exportWindFarm(row) {
  exportFarmApi(row.id)
    .then((response) => {
      exportData.value = response.status === 200 ? JSON.stringify(response.data) : null;
    })
    .catch((err) => {
      exportData.value = null;
      notifyLoadError(err);
    });
}

function cloneWindFarm(row) {
  const template = t('COMMON.WIND_FARM');
  cloneFarmApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadWindFarmsList();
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
  const template = t('COMMON.WIND_FARM');
  importWindFarm(importdata)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadWindFarmsList();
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
  loadWindFarms();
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
