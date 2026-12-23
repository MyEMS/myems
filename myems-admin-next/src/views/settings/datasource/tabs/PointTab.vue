<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.POINT_DESCRIPTION')"
      :more-text="t('SETTING.POINT_DESCRIPTION_MORE')"
    />
    <form
      method="get"
      class="form-horizontal"
    >
      <div class="form-group">
        <label class="col-sm-2 control-label">{{ t('DATA_SOURCE.SELECT_DATA_SOURCE') }}:</label>
        <div class="col-sm-4">
          <select
            v-model="currentDataSource"
            class="form-control"
            @change="changeDataSource"
          >
            <option
              :value="null"
              disabled
            >
              {{ t('COMMON.PLACEHOLDER') }}
            </option>
            <option
              v-for="dataSource in dataSources"
              :key="dataSource.id"
              :value="dataSource.id"
            >
              {{ dataSource.name }}
            </option>
          </select>
        </div>
      </div>
    </form>
    <div class="hr-line-dashed" />
    <div class="row mb-3">
      <div class="col-md-3">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addPoint"
        >
          <i class="fa fa-plus-circle" />
          {{ t('SETTING.ADD_POINT') }}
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
          @input="searchPoints"
        >
      </div>
    </div>
    <!-- Legacy point table is a plain table (no footable sorting) with a
         uib-pagination pager below it; DataTable is not used here. -->
    <table class="table table-bordered table-hover">
      <thead>
        <tr>
          <th class="text-center">
            {{ t('SETTING.ID') }}
          </th>
          <th class="text-center">
            {{ t('SETTING.NAME') }}
          </th>
          <th class="text-center">
            {{ t('POINT.OBJECT_TYPE') }}
          </th>
          <th class="text-center">
            {{ t('POINT.LATEST_VALUE') }}
          </th>
          <th class="text-center">
            {{ t('POINT.UNIT') }}
          </th>
          <th class="text-center">
            {{ t('POINT.RATIO') }}
          </th>
          <th class="text-center">
            {{ t('POINT.IS_VIRTUAL') }}
          </th>
          <th class="text-center">
            {{ t('POINT.ADDRESS') }}
          </th>
          <th class="text-center">
            {{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
          </th>
          <th class="text-center">
            {{ t('SETTING.ACTION') }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="point in pagedPoints"
          :key="point.id"
        >
          <td class="text-center">
            {{ point.id }}
          </td>
          <td class="text-center">
            {{ point.name }}
          </td>
          <td class="text-center">
            {{ objectTypeLabel(point.object_type) }}
          </td>
          <td class="text-center">
            {{ point.latest_value }}
          </td>
          <td class="text-center">
            {{ point.units }}
          </td>
          <td class="text-center">
            {{ point.ratio }}
          </td>
          <td class="text-center">
            {{ point.is_virtual ? t('SETTING.YES') : t('SETTING.NO') }}
          </td>
          <td class="text-center md">
            {{ point.address }}
          </td>
          <td class="text-center md">
            {{ point.description }}
          </td>
          <td class="text-center">
            <a
              v-write
              class="btn btn-primary btn-rounded btn-xs"
              href="#"
              @click.prevent="editPoint(point)"
            >{{ t('SETTING.EDIT') }}</a>
            <a
              v-write
              class="btn btn-danger btn-rounded btn-xs"
              href="#"
              style="margin-left: 4px"
              @click.prevent="confirmDelete(point)"
            >{{ t('SETTING.DELETE') }}</a>
            <a
              class="btn btn-danger btn-rounded btn-xs"
              href="#"
              style="margin-left: 4px"
              @click.prevent="exportPoint(point)"
            >{{ t('SETTING.EXPORT') }}</a>
            <a
              v-write
              class="btn btn-danger btn-rounded btn-xs"
              href="#"
              style="margin-left: 4px"
              @click.prevent="clonePoint(point)"
            >{{ t('SETTING.CLONE') }}</a>
          </td>
        </tr>
      </tbody>
    </table>
    <!-- uib-pagination replica: max-size 7, boundary + direction links -->
    <div
      v-if="points.length > pageSize"
      class="row"
    >
      <div class="col-sm-12 text-right">
        <ul class="pagination pagination-sm">
          <li
            class="pagination-first"
            :class="{ disabled: currentPage === 1 }"
          >
            <a
              href="#"
              @click.prevent="selectPage(1)"
            >{{ t('COMMON.FIRST') }}</a>
          </li>
          <li
            class="pagination-prev"
            :class="{ disabled: currentPage === 1 }"
          >
            <a
              href="#"
              @click.prevent="selectPage(currentPage - 1)"
            >{{ t('COMMON.PREVIOUS') }}</a>
          </li>
          <li
            v-for="page in pageNumbers"
            :key="page"
            class="pagination-page"
            :class="{ active: page === currentPage }"
          >
            <a
              href="#"
              @click.prevent="selectPage(page)"
            >{{ page }}</a>
          </li>
          <li
            class="pagination-next"
            :class="{ disabled: currentPage === totalPages }"
          >
            <a
              href="#"
              @click.prevent="selectPage(currentPage + 1)"
            >{{ t('COMMON.NEXT') }}</a>
          </li>
          <li
            class="pagination-last"
            :class="{ disabled: currentPage === totalPages }"
          >
            <a
              href="#"
              @click.prevent="selectPage(totalPages)"
            >{{ t('COMMON.LAST') }}</a>
          </li>
        </ul>
      </div>
    </div>

    <PointModal
      v-if="modal"
      :operation="modal.operation"
      :point="modal.point"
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
      :description="t('SETTING.IMPORT_POINT_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_POINT_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_POINT_FORMAT_HINT')"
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
import AppConfirm from '@/components/AppConfirm.vue';
import JsonExportModal from '@/components/JsonExportModal.vue';
import JsonImportModal from '@/components/JsonImportModal.vue';
import PointModal from '@/components/modals/PointModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listDataSources } from '@/api/datasource';
import {
  listPointsByDataSource,
  searchPoints as searchPointsApi,
  createPoint,
  updatePoint,
  deletePoint,
  exportPoint as exportPointApi,
  importPoint,
  clonePoint as clonePointApi
} from '@/api/point';

// Point tab, a port of datasource.html (second uib-tab) + PointController.
// A data source select drives the list; the first data source is selected
// automatically. The legacy table is a plain table with a custom 15-row
// uib-pagination pager (not footable), so it is rendered manually here.
// "version" is bumped by the parent whenever the data source tab changes
// data (legacy handleBroadcastDataSourceChanged -> getAllDataSources).

const props = defineProps({
  // bumped by DataSourceView after every data source CRUD/import/clone
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const dataSources = ref([]);
const currentDataSource = ref(null); // data source id, legacy ng-model
const points = ref([]);
const searchKeyword = ref('');

const pageSize = 15;
const maxSize = 7;
const currentPage = ref(1);

const modal = ref(null); // { operation, point }
const deleting = ref(null);
const exportData = ref(null); // string when the export dialog is open
const importing = ref(false);

// Legacy import_template sample (importPoint in point.controller.js), kept
// verbatim.
const importTemplate = JSON.stringify(
  {
    name: 'Point Name',
    data_source: {
      id: 1
    },
    object_type: 'ENERGY_VALUE',
    units: 'kWh',
    high_limit: 999999,
    low_limit: 0,
    higher_limit: null,
    lower_limit: null,
    ratio: 1,
    offset_constant: 0,
    is_virtual: false,
    address: '{"format": "<f", "offset": 0, "slave_id": 1, "byte_swap": true, "function_code": 3, "number_of_registers": 2}',
    description: 'Point description',
    faults: null,
    definitions: null
  },
  null,
  4
);

const totalPages = computed(() => Math.max(1, Math.ceil(points.value.length / pageSize)));

const pagedPoints = computed(() => {
  const start = (currentPage.value - 1) * pageSize;
  return points.value.slice(start, start + pageSize);
});

// uib-pagination getPages() with rotate disabled
const pageNumbers = computed(() => {
  const total = totalPages.value;
  if (total <= maxSize) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  let start = Math.max(currentPage.value - Math.floor(maxSize / 2), 1);
  let end = start + maxSize - 1;
  if (end > total) {
    end = total;
    start = end - maxSize + 1;
  }
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
});

watch(totalPages, (total) => {
  if (currentPage.value > total) {
    currentPage.value = total;
  }
});

// getAllDataSources: first load picks the first data source; later loads keep
// the current selection when it still exists, otherwise reset.
function reloadPointsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchPoints();
    return;
  }
  if (currentDataSource.value) {
    loadPointsByDataSource(currentDataSource.value);
  }
}

function loadDataSources() {
  listDataSources()
    .then((response) => {
      if (response.status === 200) {
        dataSources.value = response.data;
        if (dataSources.value.length > 0) {
          if (!currentDataSource.value) {
            currentDataSource.value = dataSources.value[0].id;
            loadPointsByDataSource(currentDataSource.value);
          } else if (dataSources.value.some((dataSource) => dataSource.id === currentDataSource.value)) {
            loadPointsByDataSource(currentDataSource.value);
          } else {
            currentDataSource.value = null;
            points.value = [];
            currentPage.value = 1;
          }
        } else {
          dataSources.value = [];
          points.value = [];
          currentDataSource.value = null;
          currentPage.value = 1;
        }
      } else {
        dataSources.value = [];
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

// getPointsByDataSourceID
const pointsGate = createLatestGate();

function loadPointsByDataSource(id) {
  const requestSeq = pointsGate.next();
  listPointsByDataSource(id)
    .then((response) => {
      if (!pointsGate.isCurrent(requestSeq)) {
        return;
      }
      points.value = response.status === 200 && Array.isArray(response.data) ? response.data : [];
      currentPage.value = 1;
    })
    .catch((err) => {
      if (!pointsGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

// searchPoints: 300ms debounce; cleared keyword without a data source empties
// the table instead of calling the API.
let searchTimer = null;
function searchPoints() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword && !currentDataSource.value) {
      points.value = [];
      currentPage.value = 1;
      return;
    }
    const requestSeq = pointsGate.next();
    searchPointsApi(keyword, currentDataSource.value)
      .then((response) => {
        if (!pointsGate.isCurrent(requestSeq)) {
          return;
        }
        points.value = response.status === 200 ? response.data : [];
        currentPage.value = 1;
      })
      .catch((err) => {
        if (!pointsGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

// changeDataSource: reset the keyword and reload the first page
function changeDataSource() {
  searchKeyword.value = '';
  currentPage.value = 1;
  loadPointsByDataSource(currentDataSource.value);
}

function selectPage(page) {
  if (page >= 1 && page <= totalPages.value && page !== currentPage.value) {
    currentPage.value = page;
  }
}

function objectTypeLabel(type) {
  return type ? t('POINT.' + type) : '';
}

function requireDataSource() {
  if (currentDataSource.value) {
    return true;
  }
  toaster.pop({
    type: 'warning',
    body: t('DATA_SOURCE.SELECT_DATA_SOURCE'),
    showCloseButton: true
  });
  return false;
}

function addPoint() {
  if (!requireDataSource()) {
    return;
  }
  modal.value = { operation: 'add', point: null };
}

function openImport() {
  if (!requireDataSource()) {
    return;
  }
  importing.value = true;
}

function editPoint(row) {
  modal.value = { operation: 'edit', point: row };
}

// Legacy ok(): the point is created/updated for the selected data source.
function onModalSave(point) {
  if (!requireDataSource()) {
    return;
  }
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  point.data_source_id = currentDataSource.value;
  const template = t('SETTING.POINT');
  const request = isEdit ? updatePoint(point) : createPoint(point);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadPointsList();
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
  const template = t('SETTING.POINT');
  deletePoint(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadPointsList();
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

// legacy exportPoint: GET the export object, then open the shared dialog
function exportPoint(row) {
  exportPointApi(row)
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

// JsonImportModal already parsed the text; post the bare object (no envelope).
function onImportSubmit(parsed) {
  importing.value = false;
  const template = t('SETTING.POINT');
  importPoint(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      if (currentDataSource.value) {
        reloadPointsList();
      }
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

function clonePoint(row) {
  const template = t('SETTING.POINT');
  clonePointApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadPointsList();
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

// legacy handleBroadcastDataSourceChanged -> getAllDataSources
watch(
  () => props.version,
  () => {
    loadDataSources();
  }
);

onMounted(() => {
  loadDataSources();
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});
</script>
