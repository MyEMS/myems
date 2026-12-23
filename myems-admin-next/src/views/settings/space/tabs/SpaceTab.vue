<template>
  <div class="row">
    <!-- Left: space tree -->
    <div class="col-lg-3">
      <div class="panel panel-primary">
        <div class="panel-heading">
          <strong>{{ t('SETTING.SELECT_SPACE') }}</strong>
        </div>
        <div
          class="panel-body"
          style="overflow: auto; max-height: 700px;"
        >
          <SpaceTree
            :spaces="spaces"
            :selected-id="selectedSpaceId"
            @select="onSpaceSelect"
          />
        </div>
      </div>
    </div>
    <!-- Right: current + children -->
    <div class="col-lg-9">
      <!-- Current Selected Space -->
      <div class="panel panel-info">
        <div class="panel-heading">
          <strong>{{ t('SPACE.CURRENT_SELECTED_SPACE') }}</strong>
        </div>
        <div class="panel-body">
          <table
            v-if="currentSpace"
            class="table table-striped"
          >
            <thead>
              <tr>
                <th>{{ t('SETTING.ID') }}</th>
                <th>{{ t('SETTING.NAME') }}</th>
                <th>{{ t('SPACE.PARENT_SPACE') }}</th>
                <th>{{ t('SETTING.IS_INPUT_COUNTED') }}</th>
                <th>{{ t('SETTING.IS_OUTPUT_COUNTED') }}</th>
                <th>{{ t('SETTING.DESCRIPTION') }}</th>
                <th>{{ t('SETTING.ACTION') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{{ currentSpace.id }}</td>
                <td>{{ currentSpace.name }}</td>
                <td>{{ currentSpace.parent_space ? currentSpace.parent_space.name : '' }}</td>
                <td>{{ currentSpace.is_input_counted ? t('SETTING.YES') : t('SETTING.NO') }}</td>
                <td>{{ currentSpace.is_output_counted ? t('SETTING.YES') : t('SETTING.NO') }}</td>
                <td>{{ currentSpace.description }}</td>
                <td>
                  <a
                    v-write
                    class="btn btn-primary btn-rounded btn-xs"
                    href="#"
                    @click.prevent="editSpace(currentSpace)"
                  >{{ t('SETTING.EDIT') }}</a>
                </td>
              </tr>
            </tbody>
          </table>
          <p
            v-else
            class="text-muted"
          >
            {{ t('SETTING.PLEASE_SELECT_SPACE_FIRST') }}
          </p>
        </div>
      </div>
      <!-- Child Spaces -->
      <div class="panel panel-primary">
        <div class="panel-heading">
          <strong>{{ t('SPACE.CHILD_SPACES') }}</strong>
          <span style="margin-left: 12px;">
            <a
              v-write
              class="btn btn-primary btn-rounded btn-xs"
              href="#"
              @click.prevent="addSpace"
            >
              <i class="fa fa-plus-circle" />
              {{ t('SETTING.ADD_SPACE') }}
            </a>
            <a
              v-write
              class="btn btn-primary btn-rounded btn-xs"
              href="#"
              style="margin-left: 6px;"
              @click.prevent="importing = true"
            >
              <i class="fa fa-upload" />
              {{ t('SETTING.IMPORT') }}
            </a>
          </span>
        </div>
        <div class="panel-body">
          <DataTable
            :columns="columns"
            :rows="childSpaces"
          >
            <template #cell-parent_space="{ row }">
              {{ row.parent_space ? row.parent_space.name : '' }}
            </template>
            <template #cell-is_input_counted="{ row }">
              {{ row.is_input_counted ? t('SETTING.YES') : t('SETTING.NO') }}
            </template>
            <template #cell-is_output_counted="{ row }">
              {{ row.is_output_counted ? t('SETTING.YES') : t('SETTING.NO') }}
            </template>
            <template #cell-action="{ row }">
              <a
                v-write
                class="btn btn-primary btn-rounded btn-xs"
                href="#"
                @click.prevent="editSpace(row)"
              >{{ t('SETTING.EDIT') }}</a>
              <a
                v-write
                class="btn btn-danger btn-rounded btn-xs"
                href="#"
                style="margin-left: 4px"
                @click.prevent="confirmDelete(row)"
              >{{ t('SETTING.DELETE') }}</a>
              <a
                class="btn btn-warning btn-rounded btn-xs"
                href="#"
                style="margin-left: 4px"
                @click.prevent="exportSpace(row)"
              >{{ t('SETTING.EXPORT') }}</a>
              <a
                v-write
                class="btn btn-success btn-rounded btn-xs"
                href="#"
                style="margin-left: 4px"
                @click.prevent="cloneSpace(row)"
              >{{ t('SETTING.CLONE') }}</a>
            </template>
          </DataTable>
        </div>
      </div>
    </div>

    <!-- Modal -->
    <SpaceModal
      v-if="modal"
      :operation="modal.operation"
      :space="modal.space"
      :parent-space-id="selectedSpaceId"
      :timezones="timezones"
      :cost-centers="settings.costcenters"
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
      :description="t('SETTING.IMPORT_SPACE_DESCRIPTION')"
      :description-more="t('SETTING.IMPORT_SPACE_DESCRIPTION_MORE')"
      :import-template="importTemplate"
      :import-template-hint="t('SETTING.IMPORT_SPACE_FORMAT_HINT')"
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
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import JsonExportModal from '@/components/JsonExportModal.vue';
import JsonImportModal from '@/components/JsonImportModal.vue';
import SpaceTree from '@/components/SpaceTree.vue';
import SpaceModal from '@/components/modals/SpaceModal.vue';
import { useToaster } from '@/composables/useToaster';
import { useSettingsStore } from '@/stores/settings';
import { listContacts } from '@/api/contact';
import {
  listSpaces,
  getSpaceChildren,
  listTimezones,
  createSpace,
  updateSpace,
  deleteSpace,
  exportSpace as exportSpaceApi,
  importSpace,
  cloneSpace as cloneSpaceApi
} from '@/api/space';

// Space CRUD tab, a port of SpaceController (space.controller.js).
// Left column: SpaceTree (replacing jstree); right column: current space info
// + children table. CRUD operations emit "changed" so the parent SpaceView
// increments spaceVersion, signalling binding tabs to refresh.

const emit = defineEmits(['changed', 'space-select']);

const { t } = useI18n();
const toaster = useToaster();
const settings = useSettingsStore();

const spaces = ref([]);
const selectedSpaceId = ref(null);
const currentSpace = ref(null);
const childSpaces = ref([]);
const timezones = ref([]);
const contacts = ref([]);

const modal = ref(null); // { operation, space }
const deleting = ref(null);
const exportData = ref(null);
const importing = ref(false);

// Legacy import_template (space.controller.js importSpace)
const importTemplate = JSON.stringify(
  {
    name: 'Add Space',
    description: 'MyEMS Space Description',
    parent_space: { id: 1, name: 'root' },
    area: 100,
    number_of_occupants: 10,
    contact: { id: 1, name: 'MyEMS Contact' },
    timezone: { id: 1, name: 'China Standard Time' },
    is_input_counted: true,
    is_output_counted: false,
    cost_center: { id: 1, name: 'MyEMS Cost Center' },
    longitude: 116.404,
    latitude: 39.915,
    meters: [],
    child_spaces: []
  },
  null,
  4
);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'parent_space', label: t('SPACE.PARENT_SPACE') },
  { key: 'is_input_counted', label: t('SETTING.IS_INPUT_COUNTED') },
  { key: 'is_output_counted', label: t('SETTING.IS_OUTPUT_COUNTED') },
  { key: 'description', label: t('SETTING.DESCRIPTION') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadSpaces() {
  listSpaces()
    .then((res) => {
      spaces.value = res.status === 200 ? res.data : [];
      // auto-select the root space (id=1) on first load
      if (selectedSpaceId.value === null && spaces.value.length) {
        const root = spaces.value.find((s) => s.id === 1) || spaces.value[0];
        onSpaceSelect(root.id);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onSpaceSelect(spaceId) {
  selectedSpaceId.value = spaceId;
  emit('space-select', spaceId);
  if (spaceId == null) {
    currentSpace.value = null;
    childSpaces.value = [];
    return;
  }
  getSpaceChildren(spaceId)
    .then((res) => {
      if (res.status === 200) {
        currentSpace.value = res.data.current || null;
        childSpaces.value = res.data.children || [];
      } else {
        currentSpace.value = null;
        childSpaces.value = [];
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadTimezones() {
  listTimezones()
    .then((res) => {
      if (res.status === 200) {
        // legacy processTimezoneData: China Standard Time first
        const list = res.data;
        const idx = list.findIndex((tz) => tz.name === 'China Standard Time');
        if (idx > 0) {
          const [cn] = list.splice(idx, 1);
          list.unshift(cn);
        }
        timezones.value = list;
      } else {
        timezones.value = [];
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadContacts() {
  listContacts()
    .then((res) => {
      contacts.value = res.status === 200 ? res.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function addSpace() {
  if (selectedSpaceId.value == null) {
    toaster.pop({ type: 'warning', body: t('SETTING.PLEASE_SELECT_SPACE_FIRST'), showCloseButton: true });
    return;
  }
  modal.value = { operation: 'add', space: null };
}

function editSpace(row) {
  modal.value = { operation: 'edit', space: row };
}

function onModalSave(space) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const request = isEdit ? updateSpace(space) : createSpace(space);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template: t('COMMON.SPACE') }),
        showCloseButton: true
      });
      refreshAfterCRUD();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t(isEdit ? 'TOASTER.ERROR_UPDATE_BODY' : 'TOASTER.ERROR_ADD_BODY', { template: t('COMMON.SPACE') }),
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
  deleteSpace(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template: t('COMMON.SPACE') }),
        showCloseButton: true
      });
      refreshAfterCRUD();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_DELETE_BODY', { template: t('COMMON.SPACE') }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function exportSpace(row) {
  exportSpaceApi(row.id)
    .then((res) => {
      exportData.value = res.status === 200 ? JSON.stringify(res.data) : null;
    })
    .catch((err) => {
      exportData.value = null;
      notifyLoadError(err);
    });
}

function onImportSubmit(parsed) {
  importing.value = false;
  importSpace(parsed)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template: t('COMMON.SPACE') }),
        showCloseButton: true
      });
      refreshAfterCRUD();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_ADD_BODY', { template: t('COMMON.SPACE') }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function cloneSpace(row) {
  cloneSpaceApi(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template: t('COMMON.SPACE') }),
        showCloseButton: true
      });
      refreshAfterCRUD();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_ADD_BODY', { template: t('COMMON.SPACE') }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function refreshAfterCRUD() {
  loadSpaces();
  if (selectedSpaceId.value != null) {
    onSpaceSelect(selectedSpaceId.value);
  }
  emit('changed');
}

onMounted(() => {
  loadSpaces();
  loadTimezones();
  loadContacts();
  settings.loadCostCenters();
});
</script>
