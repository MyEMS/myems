<template>
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="tabs-container">
          <ul class="nav nav-tabs">
            <li class="active">
              <a href="#">{{ t('SETTING.EMISSION_FACTOR_LIST') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <div class="panel-body">
                <CollapseAlert
                  :text="t('SETTING.EMISSION_FACTOR_DESCRIPTION')"
                  :more-text="t('SETTING.EMISSION_FACTOR_DESCRIPTION_MORE')"
                />
                <div class="row">
                  <div class="col-md-3">
                    <a
                      v-write
                      class="btn btn-primary btn-rounded btn-outline"
                      href="#"
                      @click.prevent="addEmissionFactor"
                    >
                      <i class="fa fa-plus-circle" />
                      {{ t('SETTING.ADD_EMISSION_FACTOR') }}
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
                      @input="searchEmissionFactors"
                    >
                  </div>
                </div>
                <DataTable
                  :columns="columns"
                  :rows="displayRows"
                >
                  <template #cell-energy_category="{ row }">
                    {{ row.energy_category && row.energy_category.name }}
                  </template>
                  <template #cell-unit_of_factor="{ row }">
                    {{ row.unit_of_factor }}
                  </template>
                  <template #cell-action="{ row }">
                    <a
                      v-write
                      class="btn btn-primary btn-rounded btn-xs"
                      href="#"
                      @click.prevent="editEmissionFactor(row)"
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
                      @click.prevent="exportEmissionFactor(row)"
                    >{{ t('SETTING.EXPORT') }}</a>
                    <a
                      v-write
                      class="btn btn-danger btn-rounded btn-xs"
                      href="#"
                      style="margin-left: 4px"
                      @click.prevent="cloneEmissionFactor(row)"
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
        {{ t('SETTING.EMISSION_FACTOR_VALIDITY_WARNING') }}
      </span>
    </div>

    <EmissionFactorModal
      v-if="modal"
      :operation="modal.operation"
      :emission-factor="modal.emissionFactor"
      :categories="settings.categories"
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
      :description="t('SETTING.IMPORT_EMISSION_FACTOR_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_EMISSION_FACTOR_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_EMISSION_FACTOR_FORMAT_HINT')"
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
import EmissionFactorModal from '@/components/modals/EmissionFactorModal.vue';
import { useToaster } from '@/composables/useToaster';
import { useSettingsStore } from '@/stores/settings';
import {
  searchEmissionFactors as searchEmissionFactorsApi,
  createEmissionFactor,
  updateEmissionFactor,
  deleteEmissionFactor,
  exportEmissionFactor as exportEmissionFactorApi,
  importEmissionFactor,
  cloneEmissionFactor as cloneEmissionFactorApi
} from '@/api/emissionfactor';

// "Emission Factor" page (menu item /settings/emissionfactor), a port of
// views/settings/emissionfactor/emissionfactor.html + EmissionFactorController.
// Same single-tab list as the tariff page: 300ms debounced search, full CRUD,
// JSON export/import/clone and the legacy amber validity warning bar. The
// factor rows carry {start_time_of_day, end_time_of_day, factor} without
// peak_type; shared lists come from the settings store (plan section 13.2).

const { t } = useI18n();
const toaster = useToaster();
const settings = useSettingsStore();

const searchKeyword = ref('');
const searchResults = ref(null); // null = not searching, show the shared list

const modal = ref(null); // { operation, emissionFactor }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);

// Legacy import_template sample (importEmissionFactor in
// emissionfactor.controller.js), kept verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Emission Factor Name',
    energy_category: { id: 1 },
    unit_of_factor: 'kgCO2/kWh',
    valid_from: '2026-01-01T00:00:00',
    valid_through: '2026-12-31T23:59:59',
    timeofuse: [
      {
        start_time_of_day: '00:00:00',
        end_time_of_day: '23:59:59',
        factor: 0.5
      }
    ]
  },
  null,
  4
);

const displayRows = computed(() =>
  searchResults.value !== null ? searchResults.value : settings.emissionfactors
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.EMISSION_FACTOR_NAME') },
  { key: 'energy_category', label: t('SETTING.CATEGORY') },
  { key: 'unit_of_factor', label: t('SETTING.UNIT') },
  { key: 'valid_from', label: t('SETTING.VALID_FROM') },
  { key: 'valid_through', label: t('SETTING.VALID_THROUGH') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

const listGate = createLatestGate();

function reloadEmissionFactorsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchEmissionFactors();
    return;
  }
  loadEmissionFactors();
}

function loadEmissionFactors() {
  listGate.next();
  searchResults.value = null;
  settings.loadEmissionFactors();
}

let searchTimer = null;
function searchEmissionFactors() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword) {
      reloadEmissionFactorsList();
      return;
    }
    const requestSeq = listGate.next();
    searchEmissionFactorsApi(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        searchResults.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addEmissionFactor() {
  modal.value = { operation: 'add', emissionFactor: null };
}

function editEmissionFactor(row) {
  modal.value = { operation: 'edit', emissionFactor: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(emissionFactor) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('SETTING.EMISSION_FACTOR');
  const request = isEdit ? updateEmissionFactor(emissionFactor) : createEmissionFactor(emissionFactor);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadEmissionFactorsList();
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
  const template = t('SETTING.EMISSION_FACTOR');
  deleteEmissionFactor(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadEmissionFactorsList();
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

// legacy exportEmissionFactor: GET the export object, then open the shared dialog
function exportEmissionFactor(row) {
  exportEmissionFactorApi(row)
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
  const template = t('SETTING.EMISSION_FACTOR');
  importEmissionFactor(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadEmissionFactorsList();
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

function cloneEmissionFactor(row) {
  const template = t('SETTING.EMISSION_FACTOR');
  cloneEmissionFactorApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadEmissionFactorsList();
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
  settings.loadEmissionFactors();
  settings.loadCategories();
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});
</script>
