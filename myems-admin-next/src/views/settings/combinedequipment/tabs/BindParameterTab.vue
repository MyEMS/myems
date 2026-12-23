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
            {{ t('COMMON.COMBINED_EQUIPMENT') }}
          </div>
          <div class="panel-body">
            <form
              role="form"
              @submit.prevent
            >
              <div class="form-group no-margin">
                <label>{{ t('COMBINED_EQUIPMENT.SELECT_COMBINED_EQUIPMENT') }}</label>
                <select
                  class="form-control"
                  :value="currentCombinedEquipment ? currentCombinedEquipment.id : null"
                  @change="onCombinedEquipmentChange"
                >
                  <option
                    :value="null"
                    disabled
                  >
                    {{ t('COMMON.PLACEHOLDER') }}
                  </option>
                  <option
                    v-for="combinedequipment in combinedequipments"
                    :key="combinedequipment.id"
                    :value="combinedequipment.id"
                  >
                    {{ combinedequipment.name }}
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
            {{ (currentCombinedEquipment ? currentCombinedEquipment.name : '') + t('COMBINED_EQUIPMENT.N_S_PARAMETER') }}
          </div>
          <div class="panel-body">
            <!-- legacy ng-show="is_show_add_parameter": the button appears
                 once a combined equipment has been selected. The button text
                 uses EQUIPMENT.ADD_PARAMETER like the legacy template. -->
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
              :rows="combinedequipmentparameters"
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

    <CombinedEquipmentParameterModal
      v-if="modal"
      :operation="modal.operation"
      :combined-equipment-parameter="modal.parameter"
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
import CombinedEquipmentParameterModal from '@/components/modals/CombinedEquipmentParameterModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listCombinedEquipments,
  listCombinedEquipmentParameters,
  createCombinedEquipmentParameter,
  updateCombinedEquipmentParameter,
  deleteCombinedEquipmentParameter,
  listCombinedEquipmentDataSourcePoints
} from '@/api/combinedequipment';
import { listMeters, listVirtualMeters, listOfflineMeters } from '@/api/meter';

// Bind parameter tab, a port of combinedequipment.html (fifth uib-tab) +
// CombinedEquipmentParameterController. A plain left combined equipment
// select plus a wide parameter table (no drag-and-drop). Unlike the equipment
// page (addpoints / editpoints endpoints and a promise gate that keeps the
// dialog closed on failure), the point options come from GET
// /combinedequipments/{id}/datasourcepoints and the legacy callback always
// opens the dialog; when editing, the datasource points are merged with the
// points of the already bound parameters, and a still-missing point of the
// edited row is appended so its name renders in the select.
// Parameter rows render the type label, the constant / point name, and the
// numerator / denominator meters as "(type)name" or "-".
// datasourceVersion carries the legacy
// handleBroadcastCombinedEquipmentDataSourceChanged broadcast (the bind data
// source tab always sends the current combined equipment id, which matches
// the selection this tab is showing).

const props = defineProps({
  version: { type: Number, default: 0 },
  datasourceVersion: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const combinedequipments = ref([]);
const combinedequipmentparameters = ref([]);
const currentCombinedEquipment = ref(null);
const mergedMeters = ref([]);
const is_show_add_parameter = ref(false);

const modal = ref(null); // { operation, parameter, points }
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('COMBINED_EQUIPMENT.PARAMETER_ID'), numeric: true },
  { key: 'name', label: t('COMBINED_EQUIPMENT.PARAMETER_NAME') },
  { key: 'parameter_type', label: t('COMBINED_EQUIPMENT.PARAMETER_TYPE') },
  { key: 'constant', label: t('COMBINED_EQUIPMENT.PARAMETER_CONSTANT') },
  { key: 'point', label: t('COMBINED_EQUIPMENT.PARAMETER_POINT') },
  { key: 'numerator', label: t('COMBINED_EQUIPMENT.PARAMETER_NUMERATOR_METER') },
  { key: 'denominator', label: t('COMBINED_EQUIPMENT.PARAMETER_DENOMINATOR_METER') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadCombinedEquipments() {
  const selectedId = currentCombinedEquipment.value ? currentCombinedEquipment.value.id : null;
  listCombinedEquipments()
    .then((response) => {
      combinedequipments.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        // keep the current selection after a CRUD broadcast
        const updated = combinedequipments.value.find(
          (combinedequipment) => combinedequipment.id === selectedId
        );
        if (updated) {
          currentCombinedEquipment.value = updated;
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

function loadParameters(combinedEquipmentId) {
  combinedequipmentparameters.value = [];
  listCombinedEquipmentParameters(combinedEquipmentId)
    .then((response) => {
      combinedequipmentparameters.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

// legacy getBoundPointsFromParameters: distinct point objects of the bound
// "point" parameters (read after loadParameters refreshed the rows).
function getBoundPointsFromParameters() {
  const boundPoints = [];
  const seen = {};
  combinedequipmentparameters.value.forEach((param) => {
    if (param.parameter_type === 'point' && param.point != null && param.point.id != null) {
      if (!seen[param.point.id]) {
        seen[param.point.id] = true;
        boundPoints.push(param.point);
      }
    }
  });
  return boundPoints;
}

// legacy getPointsByCombinedEquipmentID: read the datasource points; the
// legacy callback runs even when the request fails, so the dialog always
// opens. shouldGetBoundPoints merges in the points of the bound parameters
// (used before editing; the parameter list must already be loaded).
function fetchPoints(combinedEquipmentId, shouldGetBoundPoints) {
  return listCombinedEquipmentDataSourcePoints(combinedEquipmentId)
    .then((response) => {
      if (response.status === 200 && response.data.length > 0) {
        const dataSourcePoints = response.data;
        if (shouldGetBoundPoints) {
          const dataSourcePointIds = {};
          dataSourcePoints.forEach((point) => {
            dataSourcePointIds[point.id] = true;
          });
          const mergedPoints = dataSourcePoints.slice();
          getBoundPointsFromParameters().forEach((boundPoint) => {
            if (!dataSourcePointIds[boundPoint.id]) {
              mergedPoints.push(boundPoint);
            }
          });
          return mergedPoints;
        }
        return dataSourcePoints;
      }
      return shouldGetBoundPoints ? getBoundPointsFromParameters() : [];
    })
    .catch((err) => {
      notifyLoadError(err);
      return shouldGetBoundPoints ? getBoundPointsFromParameters() : [];
    });
}

function onCombinedEquipmentChange(event) {
  const id = event.target.value === '' ? null : Number(event.target.value);
  const combinedEquipment = combinedequipments.value.find((item) => item.id === id) || null;
  currentCombinedEquipment.value = combinedEquipment;
  if (combinedEquipment && combinedEquipment.id) {
    is_show_add_parameter.value = true;
    // legacy changeCombinedEquipment: getParametersByCombinedEquipmentID(id,
    // true) refreshes the datasource points after the parameters arrived
    loadParameters(combinedEquipment.id);
      fetchPoints(combinedEquipment.id, false);
  } else {
    is_show_add_parameter.value = false;
    combinedequipmentparameters.value = [];
  }
}

function parameterTypeText(type) {
  if (type === 'constant') {
    return t('COMBINED_EQUIPMENT.CONSTANT');
  } else if (type === 'point') {
    return t('COMBINED_EQUIPMENT.POINT');
  } else if (type === 'fraction') {
    return t('COMBINED_EQUIPMENT.FRACTION');
  }
  return type;
}

function meterText(meter) {
  if (meter == null) {
    return '-';
  }
  return '(' + meter.type + ')' + meter.name;
}

// legacy addCombinedEquipmentParameter: refresh the points, then open the
// dialog either way (no promise gate)
function addParameter() {
  const combinedEquipment = currentCombinedEquipment.value;
  if (!combinedEquipment || !combinedEquipment.id) {
    return;
  }
  fetchPoints(combinedEquipment.id, false).then((points) => {
    modal.value = { operation: 'add', parameter: null, points };
  });
}

// legacy editCombinedEquipmentParameter: refresh the points merged with the
// bound parameters' points, append the row's own point when still missing
// (ModalEditCombinedEquipmentParameterCtrl), then open the dialog
function editParameter(row) {
  const combinedEquipment = currentCombinedEquipment.value;
  if (!combinedEquipment || !combinedEquipment.id) {
    return;
  }
  fetchPoints(combinedEquipment.id, true).then((points) => {
    if (
      row.parameter_type === 'point' &&
      row.point != null &&
      row.point.id != null &&
      !points.some((point) => point.id === row.point.id)
    ) {
      points.push({ id: row.point.id, name: row.point.name });
    }
    modal.value = { operation: 'edit', parameter: row, points };
  });
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(parameter) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const combinedEquipment = currentCombinedEquipment.value;
  if (!combinedEquipment || !combinedEquipment.id) {
    return;
  }
  const template = t('COMBINED_EQUIPMENT.PARAMETER');
  const request = isEdit
    ? updateCombinedEquipmentParameter(combinedEquipment.id, parameter)
    : createCombinedEquipmentParameter(combinedEquipment.id, parameter);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadParametersAndPoints();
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
  const combinedEquipment = currentCombinedEquipment.value;
  if (!combinedEquipment || !combinedEquipment.id) {
    return;
  }
  const template = t('COMBINED_EQUIPMENT.PARAMETER');
  deleteCombinedEquipmentParameter(combinedEquipment.id, row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadParametersAndPoints();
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

// legacy getParametersByCombinedEquipmentID(id, true) after every parameter
// CRUD: refresh the rows, then the datasource points
function reloadParametersAndPoints() {
  const combinedEquipment = currentCombinedEquipment.value;
  if (!combinedEquipment || !combinedEquipment.id) {
    return;
  }
  listCombinedEquipmentParameters(combinedEquipment.id)
    .then((response) => {
      combinedequipmentparameters.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    })
    .finally(() => {
      fetchPoints(combinedEquipment.id, false);
    });
}

// legacy handleBroadcastCombinedEquipmentChanged: only the combined equipment
// list is re-read
watch(
  () => props.version,
  () => {
    loadCombinedEquipments();
  }
);

// legacy handleBroadcastCombinedEquipmentDataSourceChanged: re-read the point
// options for the current selection (the bound rows do not change)
watch(
  () => props.datasourceVersion,
  () => {
    if (currentCombinedEquipment.value && currentCombinedEquipment.value.id) {
      fetchPoints(currentCombinedEquipment.value.id, false);
    }
  }
);

onMounted(() => {
  loadCombinedEquipments();
  loadMergedMeters();
});
</script>
