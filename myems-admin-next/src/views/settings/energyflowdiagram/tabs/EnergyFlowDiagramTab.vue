<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.ENERGY_FLOW_DIAGRAM_DESCRIPTION')"
      :more-text="t('SETTING.ENERGY_FLOW_DIAGRAM_DESCRIPTION_MORE')"
    />
    <div class="row mb-3">
      <div class="col-md-3">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addDiagram"
        >
          <i class="fa fa-plus-circle" />
          {{ t('ENERGY_FLOW_DIAGRAM.ADD_ENERGY_FLOW_DIAGRAM') }}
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
      :rows="diagrams"
    >
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editDiagram(row)"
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
          @click.prevent="exportDiagram(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="cloneDiagram(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <EnergyFlowDiagramModal
      v-if="modal"
      :operation="modal.operation"
      :energyflowdiagram="modal.energyflowdiagram"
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
      :description="t('SETTING.IMPORT_ENERGY_FLOW_DIAGRAM_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_ENERGY_FLOW_DIAGRAM_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_ENERGY_FLOW_DIAGRAM_FORMAT_HINT')"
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
import EnergyFlowDiagramModal from '@/components/modals/EnergyFlowDiagramModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listEnergyFlowDiagrams,
  searchEnergyFlowDiagrams,
  createEnergyFlowDiagram,
  updateEnergyFlowDiagram,
  deleteEnergyFlowDiagram,
  exportEnergyFlowDiagram as exportDiagramApi,
  importEnergyFlowDiagram,
  cloneEnergyFlowDiagram as cloneDiagramApi
} from '@/api/energyflowdiagram';

// Energy Flow Diagram list tab, a port of energyflowdiagram.html (first
// uib-tab) + EnergyFlowDiagramController. Search is debounced 300ms; CRUD,
// JSON import, export and clone mirror the legacy toasts and emit("changed")
// to bump diagramVersion (legacy handleEmitEnergyFlowDiagramChanged).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const diagrams = ref([]);
const searchKeyword = ref('');

const modal = ref(null);
const deleting = ref(null);
const exportData = ref(null);
const importing = ref(false);

const importTemplate = JSON.stringify(
  {
    name: 'Energy Flow Diagram Name',
    nodes: [{ name: 'Node Name' }],
    links: []
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

const listGate = createLatestGate();

function reloadDiagramsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchDebounce();
    return;
  }
  loadDiagrams();
}

function loadDiagrams() {
  const requestSeq = listGate.next();
  listEnergyFlowDiagrams()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      diagrams.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

let searchTimer = null;
function searchDebounce() {
  if (searchTimer) clearTimeout(searchTimer);
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword) {
      reloadDiagramsList();
      return;
    }
    const requestSeq = listGate.next();
    searchEnergyFlowDiagrams(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        diagrams.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addDiagram() {
  modal.value = { operation: 'add', energyflowdiagram: null };
}

function editDiagram(row) {
  modal.value = { operation: 'edit', energyflowdiagram: row };
}

function onModalSave(diagram) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('COMMON.ENERGY_FLOW_DIAGRAM');
  const request = isEdit ? updateEnergyFlowDiagram(diagram) : createEnergyFlowDiagram(diagram);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadDiagramsList();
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
  const template = t('COMMON.ENERGY_FLOW_DIAGRAM');
  deleteEnergyFlowDiagram(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadDiagramsList();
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

function exportDiagram(row) {
  exportDiagramApi(row.id)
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
  const template = t('COMMON.ENERGY_FLOW_DIAGRAM');
  importEnergyFlowDiagram(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadDiagramsList();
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

function cloneDiagram(row) {
  const template = t('COMMON.ENERGY_FLOW_DIAGRAM');
  cloneDiagramApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadDiagramsList();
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
  loadDiagrams();
});

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
});
</script>
