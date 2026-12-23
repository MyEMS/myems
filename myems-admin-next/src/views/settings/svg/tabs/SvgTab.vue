<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.SVG_DESCRIPTION')"
      :more-text="t('SETTING.SVG_DESCRIPTION_MORE')"
    />
    <div class="row mb-3">
      <div class="col-md-3">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addSvg"
        >
          <i class="fa fa-plus-circle" />
          {{ t('SVG.ADD_SVG') }}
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
      :rows="svgs"
    >
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editSvg(row)"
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
          @click.prevent="exportSvgRow(row)"
        >{{ t('SETTING.EXPORT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="cloneSvgRow(row)"
        >{{ t('SETTING.CLONE') }}</a>
      </template>
    </DataTable>

    <SvgModal
      v-if="modal"
      :operation="modal.operation"
      :svg="modal.svg"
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
      :description="t('SETTING.IMPORT_SVG_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_SVG_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_SVG_FORMAT_HINT')"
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
import SvgModal from '@/components/modals/SvgModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listSvgs,
  searchSvgs,
  getSvg,
  createSvg,
  updateSvg,
  deleteSvg,
  exportSvg,
  importSvg,
  cloneSvg
} from '@/api/svg';

// SVG list tab, a port of svg.html (first uib-tab) + SVGController.
// The list is loaded with the Quickmode header (rows omit source_code), so the
// edit action first fetches the full row via GET /svgs/{id} before opening the
// dialog (matching the legacy editSVG -> getSVG flow). Search is debounced
// 300ms; CRUD / import / export / clone mirror the legacy toasts and
// emit("changed") to bump svgVersion (legacy handleEmitSVGChanged).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const svgs = ref([]);
const searchKeyword = ref('');

const modal = ref(null);
const deleting = ref(null);
const exportData = ref(null);
const importing = ref(false);

const importTemplate = JSON.stringify(
  {
    name: 'SVG Name',
    source_code: '<?xml version="1.0" encoding="UTF-8"?><svg></svg>',
    description: 'SVG description'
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

function reloadSvgsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchDebounce();
    return;
  }
  loadSvgs();
}

function loadSvgs() {
  const requestSeq = listGate.next();
  listSvgs()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      svgs.value = response.status === 200 ? response.data : [];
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
      reloadSvgsList();
      return;
    }
    const requestSeq = listGate.next();
    searchSvgs(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        svgs.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addSvg() {
  modal.value = { operation: 'add', svg: null };
}

function editSvg(row) {
  getSvg(row.id)
    .then((response) => {
      if (response.status === 200) {
        modal.value = { operation: 'edit', svg: response.data };
      } else {
        toaster.pop({
          type: 'error',
          title: t('TOASTER.ERROR_UPDATE_BODY', { template: t('COMMON.SVG') }),
          body: t((response.data && response.data.description) || 'API.ERROR'),
          showCloseButton: true
        });
      }
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_UPDATE_BODY', { template: t('COMMON.SVG') }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function onModalSave(svg) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('COMMON.SVG');
  const request = isEdit ? updateSvg(svg) : createSvg(svg);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadSvgsList();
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
  const template = t('COMMON.SVG');
  deleteSvg(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadSvgsList();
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

function exportSvgRow(row) {
  exportSvg(row.id)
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
  const template = t('COMMON.SVG');
  importSvg(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadSvgsList();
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

function cloneSvgRow(row) {
  const template = t('COMMON.SVG');
  cloneSvg(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadSvgsList();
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
});

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
});
</script>
