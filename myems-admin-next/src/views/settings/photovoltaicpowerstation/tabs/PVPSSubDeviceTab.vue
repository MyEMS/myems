<template>
  <div class="panel-body">
    <div class="row">
      <div class="col-lg-3">
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('COMMON.PHOTOVOLTAIC_POWER_STATION') }}
          </div>
          <div class="panel-body">
            <form @submit.prevent>
              <div class="form-group no-margin">
                <label>{{ t('SETTING.SELECT_PHOTOVOLTAIC_POWER_STATION') }}</label>
                <select
                  class="form-control"
                  :value="currentStation ? currentStation.id : ''"
                  @change="onStationChange"
                >
                  <option
                    value=""
                    disabled
                    hidden
                  >
                    {{ t('COMMON.PLACEHOLDER') }}
                  </option>
                  <option
                    v-for="station in stations"
                    :key="station.id"
                    :value="station.id"
                  >
                    {{ station.name }}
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
            {{ currentStation ? currentStation.name : '' }}{{ t(config.nSKey) }}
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

    <PhotovoltaicPowerStationSubDeviceModal
      v-if="modal"
      :operation="modal.operation"
      :config="config"
      :device="modal.device"
      :points="points"
      :meters="meters"
      @save="onModalSave"
      @cancel="modal = null"
    />

    <PhotovoltaicPowerStationBindPointModal
      v-if="bindModal"
      :title-key="config.toasterTemplateKey"
      :station-id="currentStation.id"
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
import PhotovoltaicPowerStationSubDeviceModal from '@/components/modals/PhotovoltaicPowerStationSubDeviceModal.vue';
import PhotovoltaicPowerStationBindPointModal from '@/components/modals/PhotovoltaicPowerStationBindPointModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listMeters } from '@/api/meter';
import {
  listPhotovoltaicPowerStations,
  listSubDevices,
  createSubDevice,
  updateSubDevice,
  deleteSubDevice,
  listPhotovoltaicPowerStationDataSources,
  listPhotovoltaicPowerStationDataSourcePoints
} from '@/api/photovoltaicpowerstation';

// Generic sub-device tab shared by the three photovoltaic power station
// sub-device tabs (invertor, grid, load), a port of the three identical
// photovoltaicpowerstation{type}.html fragments + controllers driven by the
// config from subdevices.js: a station selector on the left; on the right a
// panel titled {{currentStation.name}}{{N_S_...}} with an add button that only
// appears once a station is selected (legacy is_show_add flag) and a table
// whose ref columns print the embedded {name} objects. Row actions are edit /
// bind point / delete. Selecting a station (changePhotovoltaicPowerStation)
// loads the devices, the station data sources (bind-point dialog) and the
// station data source points (point dropdowns). Add/update reload devices,
// data sources and points like the legacy success handlers; delete reloads the
// device list only. watch version re-reads the station list (legacy
// handleBroadcastPhotovoltaicPowerStationChanged).

const props = defineProps({
  config: { type: Object, required: true }, // subdevices.js entry
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const stations = ref([]);
const devices = ref([]);
const meters = ref([]);
const datasources = ref([]);
const points = ref([]);
const currentStation = ref(null);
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

function loadStations() {
  listPhotovoltaicPowerStations()
    .then((response) => {
      stations.value = response.status === 200 ? response.data : [];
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
  listSubDevices(currentStation.value.id, props.config.segment)
    .then((response) => {
      devices.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadDataSources() {
  listPhotovoltaicPowerStationDataSources(currentStation.value.id)
    .then((response) => {
      datasources.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadDataSourcePoints() {
  listPhotovoltaicPowerStationDataSourcePoints(currentStation.value.id)
    .then((response) => {
      points.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onStationChange(event) {
  const stationId = event.target.value;
  const station = stations.value.find((item) => String(item.id) === String(stationId));
  if (!station) {
    return;
  }
  currentStation.value = station;
  showAdd.value = true; // legacy is_show_add_photovoltaicpowerstation_* set in change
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

// Legacy modal result handler: required point/meter objects get their
// {key}_id copies; optional ones are omitted from the payload when empty (JSON
// drops the undefined key) and sent as {key}_id when selected. Numbers go
// through Number() like the legacy handlers.
function onModalSave(device) {
  const isEdit = modal.value.operation === 'edit';
  const deviceId = isEdit ? device.id : null;
  modal.value = null;
  const payload = { ...device };
  for (const field of props.config.fields) {
    if (field.type === 'point' || field.type === 'meter') {
      const id = payload[field.key] ? payload[field.key].id : '';
      if (field.optional && !id) {
        payload[field.key + '_id'] = undefined;
      } else {
        payload[field.key + '_id'] = id;
      }
    } else if (field.type === 'number') {
      payload[field.key] = Number(payload[field.key]);
    }
  }
  const template = t(props.config.toasterTemplateKey);
  const request = isEdit
    ? updateSubDevice(currentStation.value.id, props.config.segment, deviceId, payload)
    : createSubDevice(currentStation.value.id, props.config.segment, payload);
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
  deleteSubDevice(currentStation.value.id, props.config.segment, row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      // legacy delete reloads the device list only
      loadDevices();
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

// legacy handleBroadcastPhotovoltaicPowerStationChanged: refresh the selector
// after the station list changed (the loaded device data is kept).
watch(
  () => props.version,
  () => {
    loadStations();
  }
);

onMounted(() => {
  loadStations();
  loadMeters();
});
</script>
