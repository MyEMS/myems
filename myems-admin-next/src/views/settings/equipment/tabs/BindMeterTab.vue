<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_METER_DESCRIPTION')"
      :more-text="t('SETTING.BIND_METER_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="equipments"
      :selected-meter="currentEquipment"
      :entity-title="t('COMMON.EQUIPMENT')"
      :select-label="t('EQUIPMENT.SELECT_EQUIPMENT')"
      :enabled="enabled"
      :bound-title="boundTitle"
      :source-title="t('SETTING.METER')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="primary"
      source-height="765px"
      :bound="bound"
      :source="currentMeters"
      @meter-change="onEquipmentChange"
      @pair="onPair"
      @unbind="onUnbind"
      @blocked="onBlocked"
    >
      <template #source-extra>
        <form
          role="form"
          @submit.prevent
        >
          <div class="form-group no-margin">
            <label>{{ t('SETTING.METER_TYPE') }}</label>
            <select
              v-model="currentMeterType"
              class="form-control m-b"
              name="metertype"
            >
              <option value="meters">
                {{ t('SETTING.METER') }}
              </option>
              <option value="virtualmeters">
                {{ t('SETTING.VIRTUAL_METER') }}
              </option>
              <option value="offlinemeters">
                {{ t('SETTING.OFFLINE_METER') }}
              </option>
            </select>
          </div>
        </form>
      </template>
    </MeterBindPanel>

    <EquipmentMeterModal
      v-if="choosingOutput"
      @save="onOutputChosen"
      @cancel="choosingOutput = false"
    />

    <AppConfirm
      v-if="pendingConfirm"
      :title="t('SETTING.CONFIRM_BIND_METER')"
      :text="pendingConfirm.message"
      :confirm-text="t('SETTING.YES')"
      :cancel-text="t('SETTING.NO')"
      @confirm="onConfirmBind"
      @cancel="pendingConfirm = null"
    />
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import MeterBindPanel from '@/components/MeterBindPanel.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import EquipmentMeterModal from '@/components/modals/EquipmentMeterModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listEquipments,
  listEquipmentMeters,
  bindEquipmentMeter,
  unbindEquipmentMeter,
  listMeterEquipments
} from '@/api/equipment';
import { listMeters, listVirtualMeters, listOfflineMeters } from '@/api/meter';

// Bind meter tab, a port of equipment.html (second uib-tab) +
// EquipmentMeterController. The middle panel lists the meters bound to the
// selected equipment across the three meter tables (GET
// /equipments/{id}/meters|virtualmeters|offlinemeters, rows tagged with
// metertype) and doubles as the bind drop target; the right column lists the
// meters of the type picked in the METER_TYPE select minus the bound ids.
// The legacy flow opens the small input/output dialog (backdrop static) on
// drop, then checks GET /meters/{id}/equipments?type=... and, when the meter
// is already bound to other equipments, asks for a SweetAlert confirmation
// before posting the pair. Rows are colored by metertype (meters ->
// btn-primary, virtualmeters -> btn-info, offlinemeters -> btn-success).
// Bound row ids combine metertype and id because the three tables have
// independent id sequences; the raw meter id is kept in meterId.
// Drag/drop is blocked until an equipment is selected, with the legacy
// DragDropWarningService toast (warning, body only).
// active=false -> true re-reads the bound list, matching the legacy
// equipment.tabSelected handler.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const equipments = ref([]);
const meters = ref([]);
const virtualmeters = ref([]);
const offlinemeters = ref([]);
const equipmentmeters = ref([]);
const currentEquipment = ref(null);
const currentMeterType = ref('meters');

const choosingOutput = ref(false);
const pendingOutput = ref(null); // { meterId, metertype }
const pendingConfirm = ref(null); // { meterId, metertype, isOutput, message }

const enabled = computed(() => Boolean(currentEquipment.value && currentEquipment.value.id));

const boundTitle = computed(
  () => (currentEquipment.value ? currentEquipment.value.name : '') + t('SETTING.N_S_METER')
);

function colorMeterType(type) {
  if (type === 'meters') {
    return 'btn-primary';
  } else if (type === 'virtualmeters') {
    return 'btn-info';
  }
  return 'btn-success';
}

function meterLabel(meter) {
  const category = meter.energy_category ? meter.energy_category.name : '';
  return '(' + category + ')' + meter.name;
}

const bound = computed(() =>
  equipmentmeters.value.map((equipmentmeter) => ({
    id: (equipmentmeter.metertype || 'meters') + '_' + equipmentmeter.id,
    name: meterLabel(equipmentmeter),
    title: (equipmentmeter.metertype || 'meters') + '|output:' + equipmentmeter.is_output,
    buttonClass: colorMeterType(equipmentmeter.metertype)
  }))
);

const currentMeters = computed(() => {
  let allMeters = [];
  if (currentMeterType.value === 'meters') {
    allMeters = meters.value;
  } else if (currentMeterType.value === 'virtualmeters') {
    allMeters = virtualmeters.value;
  } else {
    allMeters = offlinemeters.value;
  }
  const boundSet = new Set(
    equipmentmeters.value.map(
      (equipmentmeter) => (equipmentmeter.metertype || 'meters') + '_' + String(equipmentmeter.id)
    )
  );
  return allMeters
    .filter((meter) => !boundSet.has(currentMeterType.value + '_' + String(meter.id)))
    .map((meter) => ({
      id: meter.id,
      name: meterLabel(meter),
      buttonClass: colorMeterType(currentMeterType.value)
    }));
});

function loadEquipments() {
  const selectedId = currentEquipment.value ? currentEquipment.value.id : null;
  listEquipments()
    .then((response) => {
      equipments.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        // keep the current selection; refresh its bound meter list
        const updated = equipments.value.find((equipment) => equipment.id === selectedId);
        if (updated) {
          currentEquipment.value = updated;
        }
        loadEquipmentMeters(selectedId);
      }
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

function loadVirtualMeters() {
  listVirtualMeters()
    .then((response) => {
      virtualmeters.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadOfflineMeters() {
  listOfflineMeters()
    .then((response) => {
      offlinemeters.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

// legacy getMetersByEquipmentID: $q.all over the three meter tables, tagging
// every row with its metertype.
let equipmentMeterRequestSeq = 0;

function loadEquipmentMeters(equipmentId) {
  const requestSeq = ++equipmentMeterRequestSeq;
  const metertypes = ['meters', 'virtualmeters', 'offlinemeters'];
  Promise.all(
    metertypes.map((metertype) =>
      listEquipmentMeters(equipmentId, metertype)
        .then((response) =>
          (response.status === 200 ? response.data : []).map((row) => ({
            ...row,
            metertype
          }))
        )
        .catch((err) => {
          notifyLoadError(err);
          throw err;
        })
    )
  ).then((groups) => {
    if (requestSeq !== equipmentMeterRequestSeq || !currentEquipment.value || currentEquipment.value.id !== equipmentId) {
      return;
    }
    equipmentmeters.value = groups.reduce((all, group) => all.concat(group), []);
  }).catch(() => {
    // Keep the previous bound rows when any meter type fails to load.
  });
}

function onEquipmentChange(equipment) {
  currentEquipment.value = equipment;
  if (equipment && equipment.id) {
    loadEquipmentMeters(equipment.id);
  } else {
    equipmentmeters.value = [];
  }
}

function onPair(meterId) {
  if (!enabled.value) {
    return;
  }
  pendingOutput.value = { meterId, metertype: currentMeterType.value };
  choosingOutput.value = true;
}

// legacy modalInstance.result: is_output -> checkMeterBinding -> confirm ->
// performBinding.
function onOutputChosen(isOutput) {
  choosingOutput.value = false;
  const pending = pendingOutput.value;
  pendingOutput.value = null;
  if (!pending || !enabled.value) {
    return;
  }
  const equipmentId = currentEquipment.value.id;
  listMeterEquipments(pending.meterId, pending.metertype)
    .then((response) => {
      // legacy filter: drop the current equipment from the response
      const otherEquipments =
        response.status === 200
          ? response.data.filter((equipment) => equipment.id !== equipmentId)
          : [];
      if (otherEquipments.length > 0) {
        pendingConfirm.value = {
          meterId: pending.meterId,
          metertype: pending.metertype,
          isOutput,
          message: buildConfirmMessage(otherEquipments.map((equipment) => equipment.name))
        };
      } else {
        performBinding(pending.meterId, pending.metertype, isOutput);
      }
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t((err && err.title) || 'API.ERROR'),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

// legacy SweetAlert text: $translate.instant with {0}-{3} replaced by hand.
// vue-i18n treats {0} as list interpolation, so pass the literals back and
// replace them individually to keep the legacy sentence structure. Most
// legacy bundles wrap {1} in escaped quotes (\"{1}\"); the backslashes are
// dropped here (zh_CN / zh_TW already store clean quotes).
function buildConfirmMessage(otherEquipmentNames) {
  const equipmentText = t('COMMON.EQUIPMENT');
  return t('SETTING.CONFIRM_BIND_METER_MESSAGE', ['{0}', '{1}', '{2}', '{3}'])
    .replace(/\\"/g, '"')
    .replace('{0}', equipmentText)
    .replace('{1}', otherEquipmentNames.join(', '))
    .replace('{2}', equipmentText)
    .replace('{3}', equipmentText);
}

function onConfirmBind() {
  const pending = pendingConfirm.value;
  pendingConfirm.value = null;
  if (pending && enabled.value) {
    performBinding(pending.meterId, pending.metertype, pending.isOutput);
  }
}

function performBinding(meterId, metertype, isOutput) {
  const equipment = currentEquipment.value;
  if (!equipment || !equipment.id) {
    return;
  }
  bindEquipmentMeter(equipment.id, metertype, meterId, isOutput)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_METER_SUCCESS'),
        showCloseButton: true
      });
      loadEquipmentMeters(equipment.id);
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t((err && err.title) || 'API.ERROR'),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

// legacy deleteMeterPair: bound rows carry the metertype of their own table
function onUnbind(boundId) {
  if (!enabled.value) {
    return;
  }
  const text = String(boundId);
  const separator = text.indexOf('_');
  const metertype = text.slice(0, separator);
  const meterId = Number(text.slice(separator + 1));
  const equipment = currentEquipment.value;
  unbindEquipmentMeter(equipment.id, metertype, meterId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_METER_SUCCESS'),
        showCloseButton: true
      });
      loadEquipmentMeters(equipment.id);
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t((err && err.title) || 'API.ERROR'),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

// legacy DragDropWarningService.showWarning: warning toast without a title
function onBlocked() {
  toaster.pop({
    type: 'warning',
    body: t('SETTING.PLEASE_SELECT_EQUIPMENT_FIRST'),
    showCloseButton: true
  });
}

// legacy equipment.tabSelected: re-read the bound list
watch(
  () => props.active,
  (active, previous) => {
    if (active && !previous && currentEquipment.value && currentEquipment.value.id) {
      loadEquipmentMeters(currentEquipment.value.id);
    }
  }
);

// legacy handleBroadcastEquipmentChanged
watch(
  () => props.version,
  () => {
    loadEquipments();
  }
);

onMounted(() => {
  loadMeters();
  loadVirtualMeters();
  loadOfflineMeters();
  loadEquipments();
});
</script>
