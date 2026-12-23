<template>
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="tabs-container">
          <ul class="nav nav-tabs">
            <li class="active">
              <a href="#">{{ t('GATEWAY.GATEWAY') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <div class="panel-body">
                <CollapseAlert
                  :text="t('SETTING.GATEWAY_DESCRIPTION')"
                  :more-text="t('SETTING.GATEWAY_DESCRIPTION_MORE')"
                />
                <div class="row">
                  <div class="col-md-3">
                    <a
                      v-write
                      class="btn btn-primary btn-rounded btn-outline"
                      href="#"
                      @click.prevent="addGateway"
                    >
                      <i class="fa fa-plus-circle" />
                      {{ t('GATEWAY.ADD_GATEWAY') }}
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
                      @input="searchGateways"
                    >
                  </div>
                </div>
                <!-- Legacy leaves two empty <br> spacers before the table -->
                <br>
                <br>
                <DataTable
                  :columns="columns"
                  :rows="gateways"
                >
                  <template #cell-token="{ row }">
                    <span style="max-width: 400px; word-wrap: break-word;">{{ row.token }}</span>
                    <button
                      type="button"
                      class="btn btn-primary btn-rounded btn-xs"
                      @click="copyToClipboardGateway(row)"
                    >
                      {{ t('SETTING.COPY') }}
                    </button>
                  </template>
                  <template #cell-description="{ row }">
                    {{ row.description }}
                  </template>
                  <template #cell-action="{ row }">
                    <a
                      v-write
                      class="btn btn-primary btn-rounded btn-xs"
                      href="#"
                      @click.prevent="editGateway(row)"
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
                      @click.prevent="exportGateway(row)"
                    >{{ t('SETTING.EXPORT') }}</a>
                    <a
                      v-write
                      class="btn btn-danger btn-rounded btn-xs"
                      href="#"
                      style="margin-left: 4px"
                      @click.prevent="cloneGateway(row)"
                    >{{ t('SETTING.CLONE') }}</a>
                  </template>
                </DataTable>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <GatewayModal
      v-if="modal"
      :operation="modal.operation"
      :gateway="modal.gateway"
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
      :description="t('SETTING.IMPORT_GATEWAY_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_GATEWAY_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_GATEWAY_FORMAT_HINT')"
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
import GatewayModal from '@/components/modals/GatewayModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listGateways,
  searchGateways as searchGatewaysApi,
  createGateway,
  updateGateway,
  deleteGateway,
  exportGateway as exportGatewayApi,
  importGateway,
  cloneGateway as cloneGatewayApi
} from '@/api/gateway';

// "Gateway" page (menu item /settings/gateway), a port of
// views/settings/gateway/gateway.html + GatewayController (+ the pass-through
// GatewayMasterController broadcast, which has no listener in this single-tab
// page). List with a 300ms debounced search, CRUD, token copy button and the
// shared JSON export/import/clone dialogs.

const { t } = useI18n();
const toaster = useToaster();

const gateways = ref([]);
const searchKeyword = ref('');

const modal = ref(null); // { operation, gateway }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);

// Legacy import_template sample (importGateway in gateway.controller.js),
// kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Gateway Name',
    description: 'Gateway description'
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'token', label: t('GATEWAY.TOKEN') },
  { key: 'last_seen_datetime', label: t('GATEWAY.LAST_SEEN_DATETIME') },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

const listGate = createLatestGate();

function reloadGatewaysList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchGateways();
    return;
  }
  loadGateways();
}

function loadGateways() {
  const requestSeq = listGate.next();
  listGateways()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      gateways.value = response.data;
    })
    .catch((err) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

let searchTimer = null;
function searchGateways() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword) {
      reloadGatewaysList();
      return;
    }
    const requestSeq = listGate.next();
    searchGatewaysApi(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        gateways.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addGateway() {
  modal.value = { operation: 'add', gateway: null };
}

function editGateway(row) {
  modal.value = { operation: 'edit', gateway: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(gateway) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('GATEWAY.GATEWAY');
  const request = isEdit ? updateGateway(gateway) : createGateway(gateway);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadGatewaysList();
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
  const template = t('GATEWAY.GATEWAY');
  deleteGateway(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadGatewaysList();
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

// legacy exportGateway: GET the export object, then open the shared export dialog
function exportGateway(row) {
  exportGatewayApi(row)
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
  const template = t('GATEWAY.GATEWAY');
  importGateway(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadGatewaysList();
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

function cloneGateway(row) {
  const template = t('GATEWAY.GATEWAY');
  cloneGatewayApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadGatewaysList();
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

// Legacy copyToClipboardGateway: execCommand on a temp input; the clipboard
// API is tried first and the legacy path is the fallback (JsonExportModal
// uses the same order).
function copyToClipboardGateway(row) {
  const value = row.token || '';
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(value).catch(() => legacyCopy(value));
  } else {
    legacyCopy(value);
  }
  toaster.pop({
    type: 'success',
    title: t('TOASTER.SUCCESS_TITLE'),
    body: t('TOASTER.COPY_SUCCESS'),
    showCloseButton: true
  });
}

function legacyCopy(value) {
  const tempInput = document.createElement('input');
  tempInput.value = value;
  document.body.appendChild(tempInput);
  tempInput.select();
  document.execCommand('copy');
  document.body.removeChild(tempInput);
}

onMounted(() => {
  loadGateways();
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});
</script>
