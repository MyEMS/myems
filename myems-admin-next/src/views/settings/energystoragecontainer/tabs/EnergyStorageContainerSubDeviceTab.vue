<template>
  <div class="panel-body">
    <div class="row">
      <div class="col-lg-3">
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('COMMON.ENERGY_STORAGE_CONTAINER') }}
          </div>
          <div class="panel-body">
            <form @submit.prevent>
              <div class="form-group no-margin">
                <label>{{ t('SETTING.SELECT_ENERGY_STORAGE_CONTAINER') }}</label>
                <select
                  class="form-control"
                  :value="currentContainer ? currentContainer.id : ''"
                  @change="onContainerChange"
                >
                  <option
                    value=""
                    disabled
                    hidden
                  >
                    {{ t('COMMON.PLACEHOLDER') }}
                  </option>
                  <option
                    v-for="container in containers"
                    :key="container.id"
                    :value="container.id"
                  >
                    {{ container.name }}
                  </option>
                </select>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="col-lg-9">
        <div class="panel panel-primary">
          <div class="panel-heading">
            {{ currentContainer ? currentContainer.name : '' }}{{ t(config.nSKey) }}
          </div>
          <div class="panel-body">
            <a
              v-if="showAdd"
              v-write
              class="btn btn-primary btn-rounded btn-outline"
              href="#"
              @click.prevent="addDevice"
            >
              <i class="fa fa-plus-circle" />
              {{ t(config.addKey) }}
            </a>
            <DataTable
              :columns="columns"
              :rows="devices"
            >
              <template
                v-for="column in refColumns"
                #[`cell-${column.key}`]="{ row }"
                :key="column.key"
              >
                {{ row[column.key] ? row[column.key].name : '' }}
              </template>
              <template #cell-action="{ row }">
                <a
                  v-write
                  class="btn btn-primary btn-rounded btn-xs"
                  href="#"
                  @click.prevent="editDevice(row)"
                >{{ t('SETTING.EDIT') }}</a>
                <a
                  v-write
                  class="btn btn-primary btn-rounded btn-xs"
                  href="#"
                  style="margin-left: 4px"
                  @click.prevent="bindPoint(row)"
                >{{ t('SETTING.BIND_POINT') }}</a>
                <a
                  v-write
                  class="btn btn-danger btn-rounded btn-xs"
                  href="#"
                  style="margin-left: 4px"
                  @click.prevent="confirmDelete(row)"
                >{{ t('SETTING.DELETE') }}</a>
              </template>
            </DataTable>
          </div>
        </div>
      </div>
    </div>

    <EnergyStorageContainerSubDeviceModal
      v-if="modal"
      :operation="modal.operation"
      :config="config"
      :device="modal.device"
      :points="points"
      :meters="meters"
      @save="onModalSave"
      @cancel="modal = null"
    />

    <EnergyStorageContainerBindPointModal
      v-if="bindModal"
      :title-key="config.editKey"
      :container-id="currentContainer.id"
      :segment="config.segment"
      :device="bindModal.device"
      :datasources="datasources"
      @close="bindModal = null"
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
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import EnergyStorageContainerSubDeviceModal from '@/components/modals/EnergyStorageContainerSubDeviceModal.vue';
import EnergyStorageContainerBindPointModal from '@/components/modals/EnergyStorageContainerBindPointModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listMeters } from '@/api/meter';
import {
  listEnergyStorageContainers,
  listSubDevices,
  createSubDevice,
  updateSubDevice,
  deleteSubDevice,
  listEnergyStorageContainerDataSources,
  listEnergyStorageContainerDataSourcePoints
} from '@/api/energystoragecontainer';

// Generic sub-device tab shared by the eight energy storage container sub-device
// tabs (power conversion system, battery, grid, load, hvac, firecontrol, dcdc,
// sts), a port of the eight identical fragments inside
// energystoragecontainer.html + their controllers, driven by the config from
// subdevices.js: a container selector on the left; on the right a panel titled
// {{currentContainer.name}}{{N_S_...}} with an add button that only appears once
// a container is selected (legacy is_show_add_energystoragecontainer_* flag) and
// a table whose ref columns print the embedded {name} objects. Row actions are
// edit / bind point / delete. Selecting a container (changeEnergyStorageContainer)
// loads the devices, the container data sources (bind-point dialog) and the
// container data source points (point dropdowns). Add/update reload the same
// three like the legacy success handlers; delete reloads them too, except for
// the power conversion system tab whose legacy delete handler skips the data
// source reload (config.reloadDataSourcesOnDelete). watch version re-reads the
// container list (legacy handleBroadcastEnergyStorageContainerChanged).

const props = defineProps({
  config: { type: Object, required: true }, // subdevices.js entry
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const containers = ref([]);
const devices = ref([]);
const meters = ref([]);
const datasources = ref([]);
const points = ref([]);
const currentContainer = ref(null);
const showAdd = ref(false);
const modal = ref(null); // { operation, device }
const bindModal = ref(null); // { device }
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  ...props.config.columns.map((column) => ({
    key: column.key,
    label: t(column.labelKey) + (column.unit || ''),
    numeric: !column.ref && column.key !== 'name'
  })),
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

// columns rendering row[key].name through a scoped slot
const refColumns = computed(() => props.config.columns.filter((column) => column.ref));

function loadContainers() {
  listEnergyStorageContainers()
    .then((response) => {
      containers.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadMeters() {
  listMeters()
    .then((response) => {
      meters.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadDevices() {
  listSubDevices(currentContainer.value.id, props.config.segment)
    .then((response) => {
      devices.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadDataSources() {
  listEnergyStorageContainerDataSources(currentContainer.value.id)
    .then((response) => {
      datasources.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadDataSourcePoints() {
  listEnergyStorageContainerDataSourcePoints(currentContainer.value.id)
    .then((response) => {
      points.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onContainerChange(event) {
  const containerId = event.target.value;
  const container = containers.value.find((item) => String(item.id) === String(containerId));
  if (!container) {
    return;
  }
  currentContainer.value = container;
  showAdd.value = true; // legacy is_show_add_energystoragecontainer_* set in change
  loadDevices();
  loadDataSources();
  loadDataSourcePoints();
}

function addDevice() {
  modal.value = { operation: 'add', device: null };
}

function editDevice(row) {
  modal.value = { operation: 'edit', device: row };
}

function bindPoint(row) {
  bindModal.value = { device: row };
}

// Legacy modal result handler: every point/meter object gets its {key}_id copy
// (all fields are required, none are omitted); numbers go through Number() like
// the value Angular's type=number ng-model already produced.
function onModalSave(device) {
  const isEdit = modal.value.operation === 'edit';
  const deviceId = isEdit ? device.id : null;
  modal.value = null;
  const payload = { ...device };
  for (const field of props.config.fields) {
    if (field.type === 'point' || field.type === 'meter') {
      payload[field.key + '_id'] = payload[field.key] ? payload[field.key].id : '';
    } else if (field.type === 'number') {
      payload[field.key] = Number(payload[field.key]);
    }
  }
  const template = t(props.config.toasterTemplateKey);
  const request = isEdit
    ? updateSubDevice(currentContainer.value.id, props.config.segment, deviceId, payload)
    : createSubDevice(currentContainer.value.id, props.config.segment, payload);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      // legacy reloads the device list plus datasources and points after add/edit
      loadDevices();
      loadDataSources();
      loadDataSourcePoints();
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
  const template = t(props.config.toasterTemplateKey);
  deleteSubDevice(currentContainer.value.id, props.config.segment, row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      // legacy reloads the device list and the points after every delete; the
      // PCS handler is the only one that skips the data source reload
      loadDevices();
      if (props.config.reloadDataSourcesOnDelete) {
        loadDataSources();
      }
      loadDataSourcePoints();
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

// legacy handleBroadcastEnergyStorageContainerChanged: refresh the selector
// after the container list changed (the loaded device data is kept).
watch(
  () => props.version,
  () => {
    loadContainers();
  }
);

onMounted(() => {
  loadContainers();
  loadMeters();
});
</script>
