<template>
  <div class="panel-body">
    <div class="row">
      <div class="col-lg-3">
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('COMMON.MICROGRID') }}
          </div>
          <div class="panel-body">
            <form @submit.prevent>
              <div class="form-group no-margin">
                <label>{{ t('SETTING.SELECT_MICROGRID') }}</label>
                <select
                  class="form-control"
                  :value="currentMicrogrid ? currentMicrogrid.id : ''"
                  @change="onMicrogridChange"
                >
                  <option
                    value=""
                    disabled
                    hidden
                  >
                    {{ t('COMMON.PLACEHOLDER') }}
                  </option>
                  <option
                    v-for="microgrid in microgrids"
                    :key="microgrid.id"
                    :value="microgrid.id"
                  >
                    {{ microgrid.name }}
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
            {{ currentMicrogrid ? currentMicrogrid.name : '' }}{{ t(config.nSKey) }}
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

    <MicrogridSubDeviceModal
      v-if="modal"
      :operation="modal.operation"
      :config="config"
      :device="modal.device"
      :points="points"
      :meters="meters"
      @save="onModalSave"
      @cancel="modal = null"
    />

    <MicrogridBindPointModal
      v-if="bindModal"
      :title-key="config.toasterTemplateKey"
      :microgrid-id="currentMicrogrid.id"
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
import MicrogridSubDeviceModal from '@/components/modals/MicrogridSubDeviceModal.vue';
import MicrogridBindPointModal from '@/components/modals/MicrogridBindPointModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listMeters } from '@/api/meter';
import {
  listMicrogrids,
  listSubDevices,
  createSubDevice,
  updateSubDevice,
  deleteSubDevice,
  listMicrogridDataSources,
  listMicrogridDataSourcePoints
} from '@/api/microgrid';

// Generic sub-device tab shared by the eight microgrid sub-device tabs (PCS,
// PV, battery, EV charger, grid, load, heat pump, generator), a port of the
// eight identical microgrid{type}.html fragments + controllers driven by the
// config from subdevices.js: a microgrid selector on the left; on the right a
// panel titled {{currentMicrogrid.name}}{{N_S_...}} with an add button that
// only appears once a microgrid is selected (legacy is_show_add flag) and a
// table whose ref columns print the embedded {name} objects. Row actions are
// edit / bind point / delete. Selecting a microgrid (changeMicrogrid) loads
// the devices, the microgrid data sources (bind-point dialog) and the
// microgrid data source points (point dropdowns). Add/update reload devices,
// data sources and points like the legacy success handlers. watch version
// re-reads the microgrid list (legacy handleBroadcastMicrogridChanged).

const props = defineProps({
  config: { type: Object, required: true }, // subdevices.js entry
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const microgrids = ref([]);
const devices = ref([]);
const meters = ref([]);
const datasources = ref([]);
const points = ref([]);
const currentMicrogrid = ref(null);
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

function loadMicrogrids() {
  listMicrogrids()
    .then((response) => {
      microgrids.value = response.status === 200 ? response.data : [];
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
  listSubDevices(currentMicrogrid.value.id, props.config.segment)
    .then((response) => {
      devices.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadDataSources() {
  listMicrogridDataSources(currentMicrogrid.value.id)
    .then((response) => {
      datasources.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadDataSourcePoints() {
  listMicrogridDataSourcePoints(currentMicrogrid.value.id)
    .then((response) => {
      points.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onMicrogridChange(event) {
  const microgridId = event.target.value;
  const microgrid = microgrids.value.find((item) => String(item.id) === String(microgridId));
  if (!microgrid) {
    return;
  }
  currentMicrogrid.value = microgrid;
  showAdd.value = true; // legacy is_show_add_microgrid_* set in changeMicrogrid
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

// Legacy modal result handler: nested point/meter objects get their {key}_id
// copies and the API expects numbers for the numeric fields.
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
    ? updateSubDevice(currentMicrogrid.value.id, props.config.segment, deviceId, payload)
    : createSubDevice(currentMicrogrid.value.id, props.config.segment, payload);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      // legacy reloads the device list plus datasources and points after CRUD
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
  deleteSubDevice(currentMicrogrid.value.id, props.config.segment, row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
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

// legacy handleBroadcastMicrogridChanged: refresh the selector after the
// microgrid list changed (the loaded device data is intentionally kept).
watch(
  () => props.version,
  () => {
    loadMicrogrids();
  }
);

onMounted(() => {
  loadMicrogrids();
  loadMeters();
});
</script>
