<template>
  <div class="panel-body">
    <div class="col-md-3">
      <a
        v-write
        class="btn btn-primary btn-rounded btn-outline"
        href="#"
        @click.prevent="addContainer"
      >
        <i class="fa fa-plus-circle" />
        {{ t('SETTING.ADD_ENERGY_STORAGE_CONTAINER') }}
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
        @input="searchContainers"
      >
    </div>
    <br>
    <br>
    <DataTable
      :columns="columns"
      :rows="energystoragecontainers"
    >
      <template #cell-contact="{ row }">
        {{ row.contact ? row.contact.name : '' }}
      </template>
      <template #cell-cost_center="{ row }">
        {{ row.cost_center ? row.cost_center.name : '' }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editContainer(row)"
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
          @click.prevent="exportContainer(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneContainer(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <EnergyStorageContainerModal
      v-if="modal"
      :operation="modal.operation"
      :energystoragecontainer="modal.energystoragecontainer"
      :contacts="contacts"
      :costcenters="costcenters"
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
      :import-template-hint="t('SETTING.IMPORT_ENERGY_STORAGE_CONTAINER_FORMAT_HINT')"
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
import EnergyStorageContainerModal from '@/components/modals/EnergyStorageContainerModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listContacts } from '@/api/contact';
import { listCostCenters } from '@/api/costcenter';
import {
  listEnergyStorageContainers,
  searchEnergyStorageContainers as searchContainersApi,
  createEnergyStorageContainer,
  updateEnergyStorageContainer,
  deleteEnergyStorageContainer as deleteContainerApi,
  exportEnergyStorageContainer as exportContainerApi,
  importEnergyStorageContainer,
  cloneEnergyStorageContainer as cloneContainerApi
} from '@/api/energystoragecontainer';

// Energy storage container list tab, a port of energystoragecontainer.html
// (first uib-tab) + EnergyStorageContainerController: an 8-column table with
// add / import on top and a 300ms debounced keyup search (GET
// /energystoragecontainers?q=); row actions are edit / delete / export / clone.
// The dialog needs the contact and cost center dropdown lists, loaded with the
// list like the legacy controller. Every CRUD emits "changed" so the bind /
// sub-device / schedule tabs re-read their container selectors (legacy
// handleEmitEnergyStorageContainerChanged broadcast).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const energystoragecontainers = ref([]);
const contacts = ref([]);
const costcenters = ref([]);
const modal = ref(null); // { operation, energystoragecontainer }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);
const searchKeyword = ref('');

// Legacy import_template sample (importEnergyStorageContainer in
// energystoragecontainer.controller.js), kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Energy Storage Container Name',
    rated_capacity: 1000,
    rated_power: 1000,
    contact: {
      id: 1
    },
    cost_center: {
      id: 1
    },
    description: 'Energy storage container description'
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'rated_capacity', label: t('ENERGY_STORAGE_CONTAINER.RATED_CAPACITY') + '(kWh)', numeric: true },
  { key: 'rated_power', label: t('ENERGY_STORAGE_CONTAINER.RATED_POWER') + '(kW)', numeric: true },
  { key: 'contact', label: t('SETTING.CONTACT') },
  { key: 'cost_center', label: t('SETTING.COSTCENTER') },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

let searchTimer = null;

const listGate = createLatestGate();

function reloadContainersList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchContainers();
    return;
  }
  loadContainers();
}

function loadContainers() {
  const requestSeq = listGate.next();
  listEnergyStorageContainers()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      energystoragecontainers.value = response.status === 200 ? response.data : [];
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

// Legacy searchEnergyStorageContainers: 300ms debounce; empty keyword lists all.
function searchContainers() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = setTimeout(() => {
    const keyword = searchKeyword.value.trim();
    if (!keyword) {
      reloadContainersList();
      return;
    }
    const requestSeq = listGate.next();
    searchContainersApi(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        energystoragecontainers.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addContainer() {
  modal.value = { operation: 'add', energystoragecontainer: null };
}

function editContainer(row) {
  modal.value = { operation: 'edit', energystoragecontainer: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses); the
// parent maps the nested ids (cost_center_id / contact_id) and the API expects
// numbers for the capacity / power fields.
function onModalSave(container) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const payload = {
    ...container,
    cost_center_id: container.cost_center.id,
    contact_id: container.contact.id,
    rated_capacity: Number(container.rated_capacity),
    rated_power: Number(container.rated_power)
  };
  const template = t('COMMON.ENERGY_STORAGE_CONTAINER');
  const request = isEdit ? updateEnergyStorageContainer(payload) : createEnergyStorageContainer(payload);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadContainersList();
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
  const template = t('COMMON.ENERGY_STORAGE_CONTAINER');
  deleteContainerApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadContainersList();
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

function exportContainer(row) {
  exportContainerApi(row.id)
    .then((response) => {
      exportData.value = response.status === 200 ? JSON.stringify(response.data) : null;
    })
    .catch((err) => {
      exportData.value = null;
      notifyLoadError(err);
    });
}

function cloneContainer(row) {
  const template = t('COMMON.ENERGY_STORAGE_CONTAINER');
  cloneContainerApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadContainersList();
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
  const template = t('COMMON.ENERGY_STORAGE_CONTAINER');
  importEnergyStorageContainer(importdata)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadContainersList();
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
  loadContainers();
  loadContacts();
  loadCostCenters();
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});
</script>
