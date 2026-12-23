<template>
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="tabs-container">
          <ul class="nav nav-tabs">
            <li class="active">
              <a href="#">{{ t('SETTING.TARIFF_LIST') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <div class="panel-body">
                <CollapseAlert
                  :text="t('SETTING.TARIFF_DESCRIPTION')"
                  :more-text="t('SETTING.TARIFF_DESCRIPTION_MORE')"
                />
                <div class="row">
                  <div class="col-md-3">
                    <a
                      v-write
                      class="btn btn-primary btn-rounded btn-outline"
                      href="#"
                      @click.prevent="addTariff"
                    >
                      <i class="fa fa-plus-circle" />
                      {{ t('SETTING.ADD_TARIFF') }}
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
                      @input="searchTariffs"
                    >
                  </div>
                </div>
                <DataTable
                  :columns="columns"
                  :rows="tariffs"
                >
                  <template #cell-energy_category="{ row }">
                    {{ row.energy_category && row.energy_category.name }}
                  </template>
                  <template #cell-tariff_type="{ row }">
                    {{ showTariffType(row.tariff_type) }}
                  </template>
                  <template #cell-action="{ row }">
                    <a
                      v-write
                      class="btn btn-primary btn-rounded btn-xs"
                      href="#"
                      @click.prevent="editTariff(row)"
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
                      @click.prevent="exportTariff(row)"
                    >{{ t('SETTING.EXPORT') }}</a>
                    <a
                      v-write
                      class="btn btn-danger btn-rounded btn-xs"
                      href="#"
                      style="margin-left: 4px"
                      @click.prevent="cloneTariff(row)"
                    >{{ t('SETTING.CLONE') }}</a>
                  </template>
                </DataTable>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- Legacy bottom validity reminder bar (light bulb + amber panel) -->
    <div style="text-align: center; padding: 16px 20px; margin-top: 20px; background-color: #fffbe6; border-radius: 8px;">
      <i
        class="fa fa-lightbulb-o"
        style="color: #faad14; font-size: 14px; margin-right: 8px;"
      />
      <span style="color: #614700; font-size: 14px; line-height: 1.5;">
        {{ t('SETTING.TARIFF_VALIDITY_WARNING') }}
      </span>
    </div>

    <TariffModal
      v-if="modal"
      :operation="modal.operation"
      :tariff="modal.tariff"
      :categories="categories"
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
      :description="t('SETTING.IMPORT_TARIFF_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_TARIFF_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_TARIFF_FORMAT_HINT')"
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
import TariffModal from '@/components/modals/TariffModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listCategories } from '@/api/category';
import {
  listTariffs,
  searchTariffs as searchTariffsApi,
  createTariff,
  updateTariff,
  deleteTariff,
  exportTariff as exportTariffApi,
  importTariff,
  cloneTariff as cloneTariffApi
} from '@/api/tariff';

// "Energy Tariff" page (menu item /settings/tariff), a port of
// views/settings/tariff/tariff.html + TariffController. Single-tab list with
// a 300ms debounced search, full CRUD, JSON export/import/clone and the
// legacy amber validity warning bar below the table.

const { t } = useI18n();
const toaster = useToaster();

const tariffs = ref([]);
const categories = ref([]);
const searchKeyword = ref('');

const modal = ref(null); // { operation, tariff }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);

// Legacy import_template sample (importTariff in tariff.controller.js), kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Tariff Name',
    energy_category: { id: 1 },
    tariff_type: 'timeofuse',
    unit_of_price: 'CNY/kWh',
    valid_from: '2026-01-01T00:00:00',
    valid_through: '2026-12-31T23:59:59',
    timeofuse: [
      {
        start_time_of_day: '00:00:00',
        end_time_of_day: '08:00:00',
        peak_type: 'offpeak',
        price: 0.3
      }
    ]
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.TARIFF_NAME') },
  { key: 'energy_category', label: t('SETTING.CATEGORY') },
  { key: 'tariff_type', label: t('SETTING.TARIFF_TYPE') },
  { key: 'unit_of_price', label: t('SETTING.UNIT') },
  { key: 'valid_from', label: t('SETTING.TARIFF_VALID_FROM') },
  { key: 'valid_through', label: t('SETTING.TARIFF_VALID_THROUGH') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

// legacy TARIFF_TYPE constant: only "timeofuse" is defined.
function showTariffType(type) {
  return type === 'timeofuse' ? t('SETTING.TIMEOFUSE') : type;
}

const listGate = createLatestGate();

function reloadTariffsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchTariffs();
    return;
  }
  loadTariffs();
}

function loadTariffs() {
  const requestSeq = listGate.next();
  listTariffs()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      tariffs.value = response.data;
    })
    .catch((err) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

function loadCategories() {
  listCategories()
    .then((response) => {
      categories.value = response.data;
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

let searchTimer = null;
function searchTariffs() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword) {
      reloadTariffsList();
      return;
    }
    const requestSeq = listGate.next();
    searchTariffsApi(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        tariffs.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addTariff() {
  modal.value = { operation: 'add', tariff: null };
}

function editTariff(row) {
  modal.value = { operation: 'edit', tariff: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(tariff) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('SETTING.TARIFF');
  const request = isEdit ? updateTariff(tariff) : createTariff(tariff);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadTariffsList();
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
  const template = t('SETTING.TARIFF');
  deleteTariff(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadTariffsList();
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

// legacy exportTariff: GET the export object, then open the shared export dialog
function exportTariff(row) {
  exportTariffApi(row)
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
  const template = t('SETTING.TARIFF');
  importTariff(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadTariffsList();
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

function cloneTariff(row) {
  const template = t('SETTING.TARIFF');
  cloneTariffApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadTariffsList();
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
  loadTariffs();
  loadCategories();
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});
</script>
