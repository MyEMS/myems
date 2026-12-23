<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.STORE_DESCRIPTION')"
      :more-text="t('SETTING.STORE_DESCRIPTION_MORE')"
    />
    <div class="row mb-3">
      <div class="col-md-3">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addStore"
        >
          <i class="fa fa-plus-circle" />
          {{ t('SETTING.ADD_STORE') }}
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
          @input="searchDebounce"
        >
      </div>
    </div>
    <DataTable
      :columns="columns"
      :rows="stores"
    >
      <template #cell-store_type="{ row }">
        {{ row.store_type ? row.store_type.name : '' }}
      </template>
      <template #cell-contact="{ row }">
        {{ row.contact ? row.contact.name : '' }}
      </template>
      <template #cell-is_input_counted="{ row }">
        {{ row.is_input_counted === false ? t('SETTING.NO') : t('SETTING.YES') }}
      </template>
      <template #cell-is_enabled="{ row }">
        {{ row.is_enabled === false ? t('SETTING.NO') : t('SETTING.YES') }}
      </template>
      <template #cell-cost_center="{ row }">
        {{ row.cost_center ? row.cost_center.name : '' }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editStore(row)"
        >{{ t('SETTING.EDIT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
        <a
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="exportStore(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="cloneStore(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <StoreModal
      v-if="modal"
      :operation="modal.operation"
      :store="modal.store"
      :store-types="storeTypes"
      :costcenters="settings.costcenters"
      :contacts="contacts"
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
      :description="t('SETTING.IMPORT_STORE_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_STORE_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_STORE_FORMAT_HINT')"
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
import StoreModal from '@/components/modals/StoreModal.vue';
import { useToaster } from '@/composables/useToaster';
import { useSettingsStore } from '@/stores/settings';
import { listContacts } from '@/api/contact';
import { listStoreTypes } from '@/api/storetype';
import {
  listStores,
  searchStores,
  createStore,
  updateStore,
  deleteStore,
  exportStore as exportStoreApi,
  importStore,
  cloneStore as cloneStoreApi
} from '@/api/store';

// Store list tab, a port of store.html (first uib-tab) + StoreController.
// Search is debounced 300ms; CRUD, JSON import, export and clone mirror the
// legacy toasts and emit("changed") to bump storeVersion.
// Also reloads storeTypes dropdown when storeTypeVersion changes (legacy
// handleBroadcastStoreTypeChanged).

const props = defineProps({
  storeTypeVersion: { type: Number, default: 0 }
});
const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();
const settings = useSettingsStore();

const stores = ref([]);
const storeTypes = ref([]);
const contacts = ref([]);
const searchKeyword = ref('');

const modal = ref(null);
const deleting = ref(null);
const exportData = ref(null);
const importing = ref(false);

const importTemplate = JSON.stringify(
  {
    name: 'Store Name',
    address: 'Store Address',
    latitude: 39.9,
    longitude: 116.4,
    area: 100,
    store_type: { id: 1 },
    is_input_counted: true,
    is_enabled: true,
    contact: { id: 1 },
    cost_center: { id: 1 },
    description: 'Store description',
    commands: [],
    meters: [],
    offline_meters: [],
    virtual_meters: [],
    points: [],
    sensors: [],
    working_calendars: []
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'address', label: t('STORE.ADDRESS') },
  { key: 'store_type', label: t('STORE.TYPE') },
  { key: 'contact', label: t('SETTING.CONTACT') },
  { key: 'is_input_counted', label: t('SETTING.IS_INPUT_COUNTED') },
  { key: 'is_enabled', label: t('SETTING.IS_ENABLED') },
  { key: 'cost_center', label: t('SETTING.COSTCENTER') },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

const listGate = createLatestGate();

function reloadStoresList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchDebounce();
    return;
  }
  loadStores();
}

function loadStores() {
  const requestSeq = listGate.next();
  listStores()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      stores.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

function loadStoreTypes() {
  listStoreTypes()
    .then((response) => {
      storeTypes.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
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

let searchTimer = null;
function searchDebounce() {
  if (searchTimer) clearTimeout(searchTimer);
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword) {
      reloadStoresList();
      return;
    }
    const requestSeq = listGate.next();
    searchStores(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        stores.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addStore() {
  modal.value = { operation: 'add', store: null };
}

function editStore(row) {
  modal.value = { operation: 'edit', store: row };
}

function onModalSave(store) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('COMMON.STORE');
  const request = isEdit ? updateStore(store) : createStore(store);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadStoresList();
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
  const template = t('COMMON.STORE');
  deleteStore(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadStoresList();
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

function exportStore(row) {
  exportStoreApi(row.id)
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

function onImportSubmit(parsed) {
  importing.value = false;
  const template = t('COMMON.STORE');
  importStore(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadStoresList();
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

function cloneStore(row) {
  const template = t('COMMON.STORE');
  cloneStoreApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadStoresList();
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

// Reload storeTypes when the StoreTypeTab changes them
watch(() => props.storeTypeVersion, () => {
  loadStoreTypes();
});

onMounted(() => {
  loadStores();
  loadStoreTypes();
  loadContacts();
  settings.loadCostCenters();
});

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
});
</script>
