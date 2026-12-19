<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.SHOPFLOOR_DESCRIPTION')"
      :more-text="t('SETTING.SHOPFLOOR_DESCRIPTION_MORE')"
    />
    <div class="row mb-3">
      <div class="col-md-3">
        <a
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addShopfloor"
        >
          <i class="fa fa-plus-circle" />
          {{ t('SHOPFLOOR.ADD_SHOPFLOOR') }}
        </a>
        <a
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
      :rows="shopfloors"
    >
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
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editShopfloor(row)"
        >{{ t('SETTING.EDIT') }}</a>
        <a
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
        <a
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="exportShopfloor(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="cloneShopfloor(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <ShopfloorModal
      v-if="modal"
      :operation="modal.operation"
      :shopfloor="modal.shopfloor"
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
      :description="t('SETTING.IMPORT_SHOPFLOOR_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_SHOPFLOOR_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_SHOPFLOOR_FORMAT_HINT')"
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
import ShopfloorModal from '@/components/modals/ShopfloorModal.vue';
import { useToaster } from '@/composables/useToaster';
import { useSettingsStore } from '@/stores/settings';
import { listContacts } from '@/api/contact';
import {
  listShopfloors,
  searchShopfloors,
  createShopfloor,
  updateShopfloor,
  deleteShopfloor,
  exportShopfloor as exportShopfloorApi,
  importShopfloor,
  cloneShopfloor as cloneShopfloorApi
} from '@/api/shopfloor';

// Shopfloor list tab, a port of shopfloor.html (first uib-tab) + ShopfloorController.
// Search is debounced 300ms; CRUD, JSON import, export and clone mirror the
// legacy toasts and emit("changed") to bump shopfloorVersion. Unlike store
// there is no type dropdown, so no storeTypeVersion watch.

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();
const settings = useSettingsStore();

const shopfloors = ref([]);
const contacts = ref([]);
const searchKeyword = ref('');

const modal = ref(null);
const deleting = ref(null);
const exportData = ref(null);
const importing = ref(false);

const importTemplate = JSON.stringify(
  {
    name: 'Shopfloor Name',
    area: 100,
    is_input_counted: true,
    is_enabled: true,
    contact: { id: 1 },
    cost_center: { id: 1 },
    description: 'Shopfloor description',
    commands: [],
    equipments: [],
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
  { key: 'contact', label: t('SETTING.CONTACT') },
  { key: 'is_input_counted', label: t('SETTING.IS_INPUT_COUNTED') },
  { key: 'is_enabled', label: t('SETTING.IS_ENABLED') },
  { key: 'cost_center', label: t('SETTING.COSTCENTER') },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadShopfloors() {
  listShopfloors()
    .then((response) => {
      shopfloors.value = response.status === 200 ? response.data : [];
    })
    .catch(() => {
      shopfloors.value = [];
    });
}

function loadContacts() {
  listContacts()
    .then((response) => {
      contacts.value = response.status === 200 ? response.data : [];
    })
    .catch(() => {
      contacts.value = [];
    });
}

let searchTimer = null;
function searchDebounce() {
  if (searchTimer) clearTimeout(searchTimer);
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword) {
      loadShopfloors();
      return;
    }
    searchShopfloors(keyword)
      .then((response) => {
        shopfloors.value = response.status === 200 ? response.data : [];
      })
      .catch(() => {
        shopfloors.value = [];
      });
  }, 300);
}

function addShopfloor() {
  modal.value = { operation: 'add', shopfloor: null };
}

function editShopfloor(row) {
  modal.value = { operation: 'edit', shopfloor: row };
}

function onModalSave(shopfloor) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('COMMON.SHOPFLOOR');
  const request = isEdit ? updateShopfloor(shopfloor) : createShopfloor(shopfloor);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadShopfloors();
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
  const template = t('COMMON.SHOPFLOOR');
  deleteShopfloor(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadShopfloors();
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

function exportShopfloor(row) {
  exportShopfloorApi(row.id)
    .then((response) => {
      if (response.status === 200) {
        exportData.value = JSON.stringify(response.data);
      } else {
        exportData.value = null;
      }
    })
    .catch(() => {
      exportData.value = null;
    });
}

function onImportSubmit(parsed) {
  importing.value = false;
  const template = t('COMMON.SHOPFLOOR');
  importShopfloor(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadShopfloors();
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

function cloneShopfloor(row) {
  const template = t('COMMON.SHOPFLOOR');
  cloneShopfloorApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadShopfloors();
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
  loadShopfloors();
  loadContacts();
  settings.loadCostCenters();
});

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
});
</script>
