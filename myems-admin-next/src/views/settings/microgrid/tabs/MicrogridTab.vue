<template>
  <div class="panel-body">
    <div class="col-md-3">
      <a
        v-write
        class="btn btn-primary btn-rounded btn-outline"
        href="#"
        @click.prevent="addMicrogrid"
      >
        <i class="fa fa-plus-circle" />
        {{ t('SETTING.ADD_MICROGRID') }}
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
        @input="searchMicrogrids"
      >
    </div>
    <br>
    <br>
    <DataTable
      :columns="columns"
      :rows="microgrids"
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
          @click.prevent="editMicrogrid(row)"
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
          @click.prevent="exportMicrogrid(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneMicrogrid(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <MicrogridModal
      v-if="modal"
      :operation="modal.operation"
      :microgrid="modal.microgrid"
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
      :import-template-hint="t('SETTING.IMPORT_MICROGRID_FORMAT_HINT')"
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
import MicrogridModal from '@/components/modals/MicrogridModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listContacts } from '@/api/contact';
import { listCostCenters } from '@/api/costcenter';
import { listSvgs } from '@/api/svg';
import {
  listMicrogrids,
  searchMicrogrids as searchMicrogridsApi,
  createMicrogrid,
  updateMicrogrid,
  deleteMicrogrid as deleteMicrogridApi,
  exportMicrogrid as exportMicrogridApi,
  importMicrogrid,
  cloneMicrogrid as cloneMicrogridApi
} from '@/api/microgrid';

// Microgrid list tab, a port of microgrid.html (first uib-tab) +
// MicrogridController: a 13-column table with add / import on top and a
// 300ms debounced keyup search (GET /microgrids?q=); row actions are
// edit / delete / export / clone. The dialog needs the contact, cost center
// and svg (Quickmode) dropdown lists, loaded with the list like the legacy
// controller. Every CRUD emits "changed" so the sibling tabs refresh their
// microgrid selectors (legacy handleEmitMicrogridChanged broadcast).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const microgrids = ref([]);
const contacts = ref([]);
const costcenters = ref([]);
const svgs = ref([]);
const modal = ref(null); // { operation, microgrid }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);
const searchKeyword = ref('');

// Legacy import_template sample (importMicrogrid in microgrid.controller.js),
// kept verbatim (the mixed contact/cost_center objects vs flat svg_id are the
// legacy literals).
const importTemplate = JSON.stringify(
  {
    name: 'Microgrid Name',
    address: 'Microgrid address',
    postal_code: '100000',
    latitude: 39.9,
    longitude: 116.4,
    rated_capacity: 1000,
    rated_power: 1000,
    contact: { id: 1 },
    cost_center: { id: 1 },
    serial_number: 'SN0001',
    svg_id: 1,
    is_cost_data_displayed: true,
    phase_of_lifecycle: 'Operating',
    description: 'Microgrid description'
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'address', label: t('MICROGRID.ADDRESS') },
  { key: 'postal_code', label: t('MICROGRID.POSTAL_CODE') },
  { key: 'latitude', label: t('MICROGRID.LATITUDE') },
  { key: 'longitude', label: t('MICROGRID.LONGITUDE') },
  { key: 'rated_capacity', label: t('MICROGRID.RATED_CAPACITY') + '(kWh)' },
  { key: 'rated_power', label: t('MICROGRID.RATED_POWER') + '(kW)' },
  { key: 'contact', label: t('SETTING.CONTACT') },
  { key: 'cost_center', label: t('SETTING.COSTCENTER') },
  { key: 'serial_number', label: t('MICROGRID.SERIAL_NUMBER') },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

let searchTimer = null;

const listGate = createLatestGate();

function reloadMicrogridsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchMicrogrids();
    return;
  }
  loadMicrogrids();
}

function loadMicrogrids() {
  const requestSeq = listGate.next();
  listMicrogrids()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      microgrids.value = response.status === 200 ? response.data : [];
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

// Legacy searchMicrogrids: 300ms debounce; an empty keyword lists everything.
function searchMicrogrids() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = setTimeout(() => {
    const keyword = searchKeyword.value.trim();
    if (!keyword) {
      reloadMicrogridsList();
      return;
    }
    const requestSeq = listGate.next();
    searchMicrogridsApi(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        microgrids.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addMicrogrid() {
  modal.value = { operation: 'add', microgrid: null };
}

function editMicrogrid(row) {
  modal.value = { operation: 'edit', microgrid: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses); the
// parent maps the nested ids (cost_center_id / contact_id / svg_id).
function onModalSave(microgrid) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const payload = {
    ...microgrid,
    cost_center_id: microgrid.cost_center.id,
    contact_id: microgrid.contact.id,
    svg_id: microgrid.svg.id,
    latitude: Number(microgrid.latitude),
    longitude: Number(microgrid.longitude),
    rated_capacity: Number(microgrid.rated_capacity),
    rated_power: Number(microgrid.rated_power)
  };
  const template = t('COMMON.MICROGRID');
  const request = isEdit ? updateMicrogrid(payload) : createMicrogrid(payload);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadMicrogridsList();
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
  const template = t('COMMON.MICROGRID');
  deleteMicrogridApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadMicrogridsList();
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

function exportMicrogrid(row) {
  exportMicrogridApi(row.id)
    .then((response) => {
      exportData.value = response.status === 200 ? JSON.stringify(response.data) : null;
    })
    .catch((err) => {
      exportData.value = null;
      notifyLoadError(err);
    });
}

function cloneMicrogrid(row) {
  const template = t('COMMON.MICROGRID');
  cloneMicrogridApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadMicrogridsList();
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
  const template = t('COMMON.MICROGRID');
  importMicrogrid(importdata)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadMicrogridsList();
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
  loadMicrogrids();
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
