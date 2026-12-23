<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.DATASOURCE_DESCRIPTION')"
      :more-text="t('SETTING.DATASOURCE_DESCRIPTION_MORE')"
    />
    <div class="row mb-3">
      <div class="col-md-3">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addDataSource"
        >
          <i class="fa fa-plus-circle" />
          {{ t('DATA_SOURCE.ADD_DATA_SOURCE') }}
        </a>
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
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
          @input="searchDataSources"
        >
      </div>
    </div>
    <DataTable
      :columns="columns"
      :rows="dataSources"
    >
      <template #cell-gateway="{ row }">
        {{ row.gateway ? row.gateway.name : '' }}
      </template>
      <template #cell-description="{ row }">
        {{ row.description }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editDataSource(row)"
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
          @click.prevent="exportDataSource(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="cloneDataSource(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <DataSourceModal
      v-if="modal"
      :operation="modal.operation"
      :data-source="modal.dataSource"
      :gateways="gateways"
      :protocols="protocols"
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
      :description="t('SETTING.IMPORT_DATASOURCE_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_DATASOURCE_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_DATASOURCE_FORMAT_HINT')"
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
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import JsonExportModal from '@/components/JsonExportModal.vue';
import JsonImportModal from '@/components/JsonImportModal.vue';
import DataSourceModal from '@/components/modals/DataSourceModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listGateways } from '@/api/gateway';
import { listProtocols } from '@/api/protocol';
import {
  listDataSources,
  searchDataSources as searchDataSourcesApi,
  createDataSource,
  updateDataSource,
  deleteDataSource,
  exportDataSource as exportDataSourceApi,
  importDataSource,
  cloneDataSource as cloneDataSourceApi
} from '@/api/datasource';

// Data source tab, a port of datasource.html (first uib-tab) +
// DataSourceController. List with a 300ms debounced search, CRUD, import
// template with the nested points sample, JSON export and clone. Gateways
// and protocols are loaded once for the add/edit dialog dropdowns.

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const dataSources = ref([]);
const gateways = ref([]);
const protocols = ref([]);
const searchKeyword = ref('');

const modal = ref(null); // { operation, dataSource }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);

// Legacy import_template sample (importDataSource in datasource.controller.js),
// kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Data Source Name',
    gateway: {
      id: 1
    },
    protocol: 'modbus-tcp',
    connection: '{"host":"127.0.0.1","port":502,"interval_in_seconds":60}',
    description: 'Data source description',
    points: [
      {
        name: 'Point Name',
        object_type: 'ENERGY_VALUE',
        units: 'kWh',
        high_limit: 999999,
        low_limit: 0,
        higher_limit: null,
        lower_limit: null,
        ratio: 1,
        is_virtual: false,
        address: '{"format": "<f", "offset": 0, "slave_id": 1, "byte_swap": true, "function_code": 3, "number_of_registers": 2}',
        description: 'Point description',
        faults: null,
        definitions: null
      }
    ]
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'gateway', label: t('GATEWAY.GATEWAY') },
  { key: 'protocol', label: t('DATA_SOURCE.PROTOCOL') },
  { key: 'last_seen_datetime', label: t('DATA_SOURCE.LAST_SEEN_DATETIME') },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

const listGate = createLatestGate();

function reloadDataSourcesList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchDataSources();
    return;
  }
  loadDataSources();
}

function loadDataSources() {
  const requestSeq = listGate.next();
  listDataSources()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      dataSources.value = response.data;
    })
    .catch((err) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

function loadGateways() {
  listGateways()
    .then((response) => {
      gateways.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadProtocols() {
  listProtocols()
    .then((response) => {
      protocols.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

let searchTimer = null;
function searchDataSources() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword) {
      reloadDataSourcesList();
      return;
    }
    const requestSeq = listGate.next();
    searchDataSourcesApi(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        dataSources.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addDataSource() {
  modal.value = { operation: 'add', dataSource: null };
}

function editDataSource(row) {
  modal.value = { operation: 'edit', dataSource: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses). The
// dialog already returns the flat gateway_id the API expects.
function onModalSave(dataSource) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('COMMON.DATA_SOURCE');
  const request = isEdit ? updateDataSource(dataSource) : createDataSource(dataSource);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadDataSourcesList();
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
  const template = t('COMMON.DATA_SOURCE');
  deleteDataSource(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadDataSourcesList();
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

// legacy exportDataSource: GET the export object, then open the shared dialog
function exportDataSource(row) {
  exportDataSourceApi(row)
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

function openImport() {
  importing.value = true;
}

// JsonImportModal already parsed the text; post the bare object (no envelope).
function onImportSubmit(parsed) {
  importing.value = false;
  const template = t('COMMON.DATA_SOURCE');
  importDataSource(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadDataSourcesList();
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

function cloneDataSource(row) {
  const template = t('COMMON.DATA_SOURCE');
  cloneDataSourceApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadDataSourcesList();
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
  loadDataSources();
  loadGateways();
  loadProtocols();
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});
</script>
