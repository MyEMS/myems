<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.DISTRIBUTION_SYSTEM_DESCRIPTION')"
      :more-text="t('SETTING.DISTRIBUTION_SYSTEM_DESCRIPTION_MORE')"
    />
    <div class="row mb-3">
      <div class="col-md-3">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addSystem"
        >
          <i class="fa fa-plus-circle" />
          {{ t('DISTRIBUTION_SYSTEM.ADD_DISTRIBUTION_SYSTEM') }}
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
      :rows="systems"
    >
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editSystem(row)"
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
          @click.prevent="exportSystemRow(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="cloneSystemRow(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <DistributionSystemModal
      v-if="modal"
      :operation="modal.operation"
      :system="modal.system"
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
      :description="t('SETTING.IMPORT_DISTRIBUTION_SYSTEM_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_DISTRIBUTION_SYSTEM_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_DISTRIBUTION_SYSTEM_FORMAT_HINT')"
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
import DistributionSystemModal from '@/components/modals/DistributionSystemModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listSvgs } from '@/api/svg';
import {
  listDistributionSystems,
  searchDistributionSystems,
  createDistributionSystem,
  updateDistributionSystem,
  deleteDistributionSystem,
  exportDistributionSystem,
  importDistributionSystem,
  cloneDistributionSystem
} from '@/api/distributionsystem';

// Distribution system list tab, a port of distributionsystem.html (first
// uib-tab) + DistributionSystemController.
// Unlike the svg page, GET /distributionsystems returns full rows (the nested
// svg is present, source_code included), so edit opens the dialog straight from
// the row without an extra fetch. The dialog's svg select is populated from the
// Quickmode svg list (names only), matching the legacy getAllSVGs. Search is
// debounced 300ms; CRUD / import / export / clone mirror the legacy toasts and
// emit("changed") to bump systemVersion (handleEmitDistributionSystemChanged).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const systems = ref([]);
const svgs = ref([]);
const searchKeyword = ref('');

const modal = ref(null);
const deleting = ref(null);
const exportData = ref(null);
const importing = ref(false);

const importTemplate = JSON.stringify(
  {
    name: 'Distribution System Name',
    svg: { id: 1 },
    description: 'Distribution system description',
    circuits: [
      {
        name: 'Circuit Name',
        distribution_room: 'Distribution Room',
        switchgear: 'Switchgear',
        peak_load: 100,
        peak_current: 200,
        customers: 'Customer',
        meters: 'Meter Name',
        points: []
      }
    ]
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  {
    key: 'description',
    label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')'
  },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

const listGate = createLatestGate();

function reloadSystemsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchDebounce();
    return;
  }
  loadSystems();
}

function loadSystems() {
  const requestSeq = listGate.next();
  listDistributionSystems()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      systems.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

function loadSvgs() {
  listSvgs()
    .then((response) => {
      svgs.value = response.status === 200 ? response.data : [];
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
      reloadSystemsList();
      return;
    }
    const requestSeq = listGate.next();
    searchDistributionSystems(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        systems.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addSystem() {
  modal.value = { operation: 'add', system: null };
}

function editSystem(row) {
  modal.value = { operation: 'edit', system: row };
}

function onModalSave(system) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('COMMON.DISTRIBUTION_SYSTEM');
  const request = isEdit ? updateDistributionSystem(system) : createDistributionSystem(system);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadSystemsList();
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
  const template = t('COMMON.DISTRIBUTION_SYSTEM');
  deleteDistributionSystem(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadSystemsList();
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

function exportSystemRow(row) {
  exportDistributionSystem(row.id)
    .then((response) => {
      exportData.value = response.status === 200 ? JSON.stringify(response.data) : null;
    })
    .catch((err) => {
      exportData.value = null;
      notifyLoadError(err);
    });
}

function onImportSubmit(parsed) {
  importing.value = false;
  const template = t('COMMON.DISTRIBUTION_SYSTEM');
  importDistributionSystem(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadSystemsList();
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

function cloneSystemRow(row) {
  const template = t('COMMON.DISTRIBUTION_SYSTEM');
  cloneDistributionSystem(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadSystemsList();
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
  loadSvgs();
  loadSystems();
});

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
});
</script>
