<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.TENANT_DESCRIPTION')"
      :more-text="t('SETTING.TENANT_DESCRIPTION_MORE')"
    />
    <div class="row mb-3">
      <div class="col-md-3">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addTenant"
        >
          <i class="fa fa-plus-circle" />
          {{ t('SETTING.ADD_TENANT') }}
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
      :rows="tenants"
    >
      <template #cell-tenant_type="{ row }">
        {{ row.tenant_type ? row.tenant_type.name : '' }}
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
      <template #cell-is_key_tenant="{ row }">
        {{ row.is_key_tenant === false ? t('SETTING.NO') : t('SETTING.YES') }}
      </template>
      <template #cell-is_in_lease="{ row }">
        {{ row.is_in_lease === false ? t('SETTING.NO') : t('SETTING.YES') }}
      </template>
      <template #cell-cost_center="{ row }">
        {{ row.cost_center ? row.cost_center.name : '' }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editTenant(row)"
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
          @click.prevent="exportTenant(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="cloneTenant(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <TenantModal
      v-if="modal"
      :operation="modal.operation"
      :tenant="modal.tenant"
      :tenant-types="tenantTypes"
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
      :description="t('SETTING.IMPORT_TENANT_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_TENANT_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_TENANT_FORMAT_HINT')"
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
import TenantModal from '@/components/modals/TenantModal.vue';
import { useToaster } from '@/composables/useToaster';
import { useSettingsStore } from '@/stores/settings';
import { listContacts } from '@/api/contact';
import { listTenantTypes } from '@/api/tenanttype';
import {
  listTenants,
  searchTenants,
  createTenant,
  updateTenant,
  deleteTenant,
  exportTenant as exportTenantApi,
  importTenant,
  cloneTenant as cloneTenantApi
} from '@/api/tenant';

// Tenant list tab, a port of tenant.html (first uib-tab) + TenantController.
// Search is debounced 300ms; CRUD, JSON import, export and clone mirror the
// legacy toasts and emit("changed") to bump tenantVersion.
// Also reloads tenantTypes dropdown when tenantTypeVersion changes (legacy
// handleBroadcastTenantTypeChanged).

const props = defineProps({
  tenantTypeVersion: { type: Number, default: 0 }
});
const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();
const settings = useSettingsStore();

const tenants = ref([]);
const tenantTypes = ref([]);
const contacts = ref([]);
const searchKeyword = ref('');

const modal = ref(null);
const deleting = ref(null);
const exportData = ref(null);
const importing = ref(false);

const importTemplate = JSON.stringify(
  {
    name: 'Tenant Name',
    buildings: 'Building A',
    floors: '1F',
    rooms: '101',
    area: 100,
    tenant_type: { id: 1 },
    is_input_counted: true,
    is_enabled: true,
    is_key_tenant: false,
    lease_number: 'L2026001',
    is_in_lease: true,
    lease_start_datetime: '2026-01-01T00:00:00',
    lease_end_datetime: '2026-12-31T23:59:59',
    contact: { id: 1 },
    cost_center: { id: 1 },
    description: 'Tenant description',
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
  { key: 'buildings', label: t('TENANT.BUILDINGS') },
  { key: 'floors', label: t('TENANT.FLOORS') },
  { key: 'rooms', label: t('TENANT.ROOMS') },
  { key: 'area', label: t('SETTING.AREA'), numeric: true },
  { key: 'tenant_type', label: t('TENANT.TYPE') },
  { key: 'contact', label: t('SETTING.CONTACT') },
  { key: 'is_input_counted', label: t('SETTING.IS_INPUT_COUNTED') },
  { key: 'is_enabled', label: t('SETTING.IS_ENABLED') },
  { key: 'is_key_tenant', label: t('TENANT.IS_KEY_TENANT') },
  { key: 'lease_number', label: t('TENANT.LEASE_NUMBER') },
  { key: 'lease_start_datetime', label: t('TENANT.LEASE_START_DATETIME') },
  { key: 'lease_end_datetime', label: t('TENANT.LEASE_END_DATETIME') },
  { key: 'is_in_lease', label: t('TENANT.IS_IN_LEASE') },
  { key: 'cost_center', label: t('SETTING.COSTCENTER') },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

const listGate = createLatestGate();

function reloadTenantsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchDebounce();
    return;
  }
  loadTenants();
}

function loadTenants() {
  const requestSeq = listGate.next();
  listTenants()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      tenants.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

function loadTenantTypes() {
  listTenantTypes()
    .then((response) => {
      tenantTypes.value = response.status === 200 ? response.data : [];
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
      reloadTenantsList();
      return;
    }
    const requestSeq = listGate.next();
    searchTenants(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        tenants.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addTenant() {
  modal.value = { operation: 'add', tenant: null };
}

function editTenant(row) {
  modal.value = { operation: 'edit', tenant: row };
}

function onModalSave(tenant) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('COMMON.TENANT');
  const request = isEdit ? updateTenant(tenant) : createTenant(tenant);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadTenantsList();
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
  const template = t('COMMON.TENANT');
  deleteTenant(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadTenantsList();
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

function exportTenant(row) {
  exportTenantApi(row.id)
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
  const template = t('COMMON.TENANT');
  importTenant(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadTenantsList();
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

function cloneTenant(row) {
  const template = t('COMMON.TENANT');
  cloneTenantApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadTenantsList();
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

// Reload tenantTypes when the TenantTypeTab changes them
watch(() => props.tenantTypeVersion, () => {
  loadTenantTypes();
});

onMounted(() => {
  loadTenants();
  loadTenantTypes();
  loadContacts();
  settings.loadCostCenters();
});

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
});
</script>
