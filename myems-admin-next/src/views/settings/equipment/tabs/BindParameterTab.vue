<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_PARAMETER_DESCRIPTION')"
      :more-text="t('SETTING.BIND_PARAMETER_DESCRIPTION_MORE')"
    />
    <div class="row">
      <div class="col-lg-3">
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('COMMON.EQUIPMENT') }}
          </div>
          <div class="panel-body">
            <form
              role="form"
              @submit.prevent
            >
              <div class="form-group no-margin">
                <label>{{ t('EQUIPMENT.SELECT_EQUIPMENT') }}</label>
                <select
                  class="form-control"
                  :value="currentEquipment ? currentEquipment.id : null"
                  @change="onEquipmentChange"
                >
                  <option
                    :value="null"
                    disabled
                  >
                    {{ t('COMMON.PLACEHOLDER') }}
                  </option>
                  <option
                    v-for="equipment in equipments"
                    :key="equipment.id"
                    :value="equipment.id"
                  >
                    {{ equipment.name }}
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
            {{ (currentEquipment ? currentEquipment.name : '') + t('EQUIPMENT.N_S_PARAMETER') }}
          </div>
          <div class="panel-body">
            <!-- legacy ng-show="is_show_add_parameter": the button appears
                 once an equipment has been selected. -->
            <a
              v-show="is_show_add_parameter"
              v-write
              class="btn btn-primary btn-rounded btn-outline"
              href="#"
              @click.prevent="addParameter"
            >
              <i class="fa fa-plus-circle" />
              {{ t('EQUIPMENT.ADD_PARAMETER') }}
            </a>
            <DataTable
              :columns="columns"
              :rows="equipmentparameters"
            >
              <template #cell-parameter_type="{ row }">
                {{ parameterTypeText(row.parameter_type) }}
              </template>
              <template #cell-constant="{ row }">
                {{ row.parameter_type === 'constant' ? row.constant : '-' }}
              </template>
              <template #cell-point="{ row }">
                {{ row.parameter_type === 'point' && row.point ? row.point.name : '-' }}
              </template>
              <template #cell-numerator="{ row }">
                {{ meterText(row.numerator_meter) }}
              </template>
              <template #cell-denominator="{ row }">
                {{ meterText(row.denominator_meter) }}
              </template>
              <template #cell-action="{ row }">
                <a
                  v-write
                  class="btn btn-primary btn-rounded btn-xs"
                  href="#"
                  @click.prevent="editParameter(row)"
                >{{ t('SETTING.EDIT') }}</a>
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

    <EquipmentParameterModal
      v-if="modal"
      :operation="modal.operation"
      :equipment-parameter="modal.parameter"
      :points="modal.points"
      :merged-meters="mergedMeters"
      @save="onModalSave"
      @cancel="modal = null"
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
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import EquipmentParameterModal from '@/components/modals/EquipmentParameterModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listEquipments,
  listEquipmentParameters,
  createEquipmentParameter,
  updateEquipmentParameter,
  deleteEquipmentParameter,
  listEquipmentAddPoints,
  listEquipmentEditPoints
} from '@/api/equipment';
import { listMeters, listVirtualMeters, listOfflineMeters } from '@/api/meter';

// Bind parameter tab, a port of equipment.html (fourth uib-tab) +
// EquipmentParameterController. A plain left equipment select plus a wide
// parameter table (no drag-and-drop). The point options come from the
// equipment-scoped addpoints / editpoints endpoints and must be awaited
// before the dialog opens (the legacy promise gate: on failure no dialog).
// The legacy initTab also read the full points list but neither dialog used
// it, so that call is skipped here.
// Parameter rows render the type label, the constant / point name, and the
// numerator / denominator meters as "(type)name" or "-".
// active is not part of this tab's contract (the legacy controller only
// re-read the equipment list on broadcast); version carries that signal.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const equipments = ref([]);
const equipmentparameters = ref([]);
const currentEquipment = ref(null);
const mergedMeters = ref([]);
const is_show_add_parameter = ref(false);

const modal = ref(null); // { operation, parameter, points }
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('EQUIPMENT.PARAMETER_ID'), numeric: true },
  { key: 'name', label: t('EQUIPMENT.PARAMETER_NAME') },
  { key: 'parameter_type', label: t('EQUIPMENT.PARAMETER_TYPE') },
  { key: 'constant', label: t('EQUIPMENT.PARAMETER_CONSTANT') },
  { key: 'point', label: t('EQUIPMENT.PARAMETER_POINT') },
  { key: 'numerator', label: t('EQUIPMENT.PARAMETER_NUMERATOR_METER') },
  { key: 'denominator', label: t('EQUIPMENT.PARAMETER_DENOMINATOR_METER') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadEquipments() {
  const selectedId = currentEquipment.value ? currentEquipment.value.id : null;
  listEquipments()
    .then((response) => {
      equipments.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        // keep the current selection after a CRUD broadcast
        const updated = equipments.value.find((equipment) => equipment.id === selectedId);
        if (updated) {
          currentEquipment.value = updated;
        }
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

// legacy getMergedMeters: meter/ + offlinemeter/ + virtualmeter/ prefixed
// names; the uuid is the value sent as numerator_meter_uuid /
// denominator_meter_uuid.
function loadMergedMeters() {
  const merged = [];
  Promise.all([
    listMeters()
      .then((response) => {
        if (response.status === 200) {
          response.data.forEach((meter) => {
            merged.push({ uuid: meter.uuid, name: 'meter/' + meter.name });
          });
        }
      })
      .catch((err) => {
        notifyLoadError(err);
        throw err;
      }),
    listOfflineMeters()
      .then((response) => {
        if (response.status === 200) {
          response.data.forEach((offlinemeter) => {
            merged.push({ uuid: offlinemeter.uuid, name: 'offlinemeter/' + offlinemeter.name });
          });
        }
      })
      .catch((err) => {
        notifyLoadError(err);
        throw err;
      }),
    listVirtualMeters()
      .then((response) => {
        if (response.status === 200) {
          response.data.forEach((virtualmeter) => {
            merged.push({ uuid: virtualmeter.uuid, name: 'virtualmeter/' + virtualmeter.name });
          });
        }
      })
      .catch((err) => {
        notifyLoadError(err);
        throw err;
      })
  ]).then(() => {
    mergedMeters.value = merged;
  }).catch(() => {
    // Keep the previous merged meter list when any source fails to load.
  });
}

function loadParameters(equipmentId) {
  equipmentparameters.value = [];
  listEquipmentParameters(equipmentId)
    .then((response) => {
      equipmentparameters.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onEquipmentChange(event) {
  const id = event.target.value === '' ? null : Number(event.target.value);
  const equipment = equipments.value.find((item) => item.id === id) || null;
  currentEquipment.value = equipment;
  is_show_add_parameter.value = true;
  if (equipment && equipment.id) {
    loadParameters(equipment.id);
  } else {
    equipmentparameters.value = [];
  }
}

function parameterTypeText(type) {
  if (type === 'constant') {
    return t('EQUIPMENT.CONSTANT');
  } else if (type === 'point') {
    return t('EQUIPMENT.POINT');
  } else if (type === 'fraction') {
    return t('EQUIPMENT.FRACTION');
  }
  return type;
}

function meterText(meter) {
  if (meter == null) {
    return '-';
  }
  return '(' + meter.type + ')' + meter.name;
}

// legacy addEquipmentParameter: wait for addpoints, then open the dialog
function addParameter() {
  const equipment = currentEquipment.value;
  if (!equipment || !equipment.id) {
    return;
  }
  listEquipmentAddPoints(equipment.id)
    .then((response) => {
      if (response.status === 200) {
        modal.value = { operation: 'add', parameter: null, points: response.data };
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

// legacy editEquipmentParameter: wait for editpoints, then open the dialog
function editParameter(row) {
  const equipment = currentEquipment.value;
  if (!equipment || !equipment.id) {
    return;
  }
  listEquipmentEditPoints(equipment.id, row.id)
    .then((response) => {
      if (response.status === 200) {
        modal.value = { operation: 'edit', parameter: row, points: response.data };
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(parameter) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const equipment = currentEquipment.value;
  if (!equipment || !equipment.id) {
    return;
  }
  const template = t('EQUIPMENT.PARAMETER');
  const request = isEdit
    ? updateEquipmentParameter(equipment.id, parameter)
    : createEquipmentParameter(equipment.id, parameter);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadParameters(equipment.id);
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
  const equipment = currentEquipment.value;
  if (!equipment || !equipment.id) {
    return;
  }
  const template = t('EQUIPMENT.PARAMETER');
  deleteEquipmentParameter(equipment.id, row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadParameters(equipment.id);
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

// legacy handleBroadcastEquipmentChanged: only the equipment list is re-read
watch(
  () => props.version,
  () => {
    loadEquipments();
  }
);

onMounted(() => {
  loadEquipments();
  loadMergedMeters();
});
</script>
