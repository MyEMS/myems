<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_METER_DESCRIPTION')"
      :more-text="t('SETTING.BIND_METER_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="combinedequipments"
      :selected-meter="currentCombinedEquipment"
      :entity-title="t('COMMON.COMBINED_EQUIPMENT')"
      :select-label="t('COMBINED_EQUIPMENT.SELECT_COMBINED_EQUIPMENT')"
      :enabled="enabled"
      :bound-title="boundTitle"
      :source-title="t('SETTING.METER')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="primary"
      source-height="765px"
      :bound="bound"
      :source="currentMeters"
      @meter-change="onCombinedEquipmentChange"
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

    <CombinedEquipmentMeterModal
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
import CombinedEquipmentMeterModal from '@/components/modals/CombinedEquipmentMeterModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listCombinedEquipments,
  listCombinedEquipmentMeters,
  bindCombinedEquipmentMeter,
  unbindCombinedEquipmentMeter,
  listMeterCombinedEquipments
} from '@/api/combinedequipment';
import { listMeters, listVirtualMeters, listOfflineMeters } from '@/api/meter';

// Bind meter tab, a port of combinedequipment.html (third uib-tab) +
// CombinedEquipmentMeterController. The middle panel lists the meters bound
// to the selected combined equipment across the three meter tables (GET
// /combinedequipments/{id}/meters|virtualmeters|offlinemeters, rows tagged
// with metertype) and doubles as the bind drop target; the right column lists
// the meters of the type picked in the METER_TYPE select minus the bound ids.
// The legacy flow opens the small input/output dialog (backdrop static) on
// drop, then checks GET /meters/{id}/combinedequipments?type=... and, when
// the meter is already bound to other combined equipments, asks for a
// SweetAlert confirmation before posting the pair. Rows are colored by
// metertype (meters -> btn-primary, virtualmeters -> btn-info, offlinemeters
// -> btn-success).
// Bound row ids combine metertype and id because the three tables have
// independent id sequences; the raw meter id is kept for the delete call.
// Drag/drop is blocked until a combined equipment is selected, with the
// legacy DragDropWarningService toast (warning, body only).
// active=false -> true re-reads the bound list, matching the legacy
// combinedequipment.tabSelected handler.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const combinedequipments = ref([]);
const meters = ref([]);
const virtualmeters = ref([]);
const offlinemeters = ref([]);
const combinedequipmentmeters = ref([]);
const currentCombinedEquipment = ref(null);
const currentMeterType = ref('meters');

const choosingOutput = ref(false);
const pendingOutput = ref(null); // { meterId, metertype }
const pendingConfirm = ref(null); // { meterId, metertype, isOutput, message }

const enabled = computed(
  () => Boolean(currentCombinedEquipment.value && currentCombinedEquipment.value.id)
);

const boundTitle = computed(
  () =>
    (currentCombinedEquipment.value ? currentCombinedEquipment.value.name : '') +
    t('SETTING.N_S_METER')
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
  combinedequipmentmeters.value.map((combinedequipmentmeter) => ({
    id: (combinedequipmentmeter.metertype || 'meters') + '_' + combinedequipmentmeter.id,
    name: meterLabel(combinedequipmentmeter),
    title:
      (combinedequipmentmeter.metertype || 'meters') +
      '|output:' +
      combinedequipmentmeter.is_output,
    buttonClass: colorMeterType(combinedequipmentmeter.metertype)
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
  // legacy filterAvailableMeters: composite metertype_id keys per table
  const boundSet = new Set(
    combinedequipmentmeters.value.map(
      (combinedequipmentmeter) =>
        (combinedequipmentmeter.metertype || 'meters') + '_' + String(combinedequipmentmeter.id)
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

function loadCombinedEquipments() {
  const selectedId = currentCombinedEquipment.value ? currentCombinedEquipment.value.id : null;
  listCombinedEquipments()
    .then((response) => {
      combinedequipments.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        // keep the current selection; refresh its bound meter list
        const updated = combinedequipments.value.find(
          (combinedequipment) => combinedequipment.id === selectedId
        );
        if (updated) {
          currentCombinedEquipment.value = updated;
        }
        loadCombinedEquipmentMeters(selectedId);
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

// legacy getMetersByCombinedEquipmentID: $q.all over the three meter tables,
// tagging every row with its metertype.
let combinedEquipmentMeterRequestSeq = 0;

function loadCombinedEquipmentMeters(combinedEquipmentId) {
  const requestSeq = ++combinedEquipmentMeterRequestSeq;
  const metertypes = ['meters', 'virtualmeters', 'offlinemeters'];
  Promise.all(
    metertypes.map((metertype) =>
      listCombinedEquipmentMeters(combinedEquipmentId, metertype)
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
    if (
      requestSeq !== combinedEquipmentMeterRequestSeq ||
      !currentCombinedEquipment.value ||
      currentCombinedEquipment.value.id !== combinedEquipmentId
    ) {
      return;
    }
    combinedequipmentmeters.value = groups.reduce((all, group) => all.concat(group), []);
  }).catch(() => {
    // Keep the previous bound rows when any meter type fails to load.
  });
}

function onCombinedEquipmentChange(combinedEquipment) {
  currentCombinedEquipment.value = combinedEquipment;
  if (combinedEquipment && combinedEquipment.id) {
    loadCombinedEquipmentMeters(combinedEquipment.id);
  } else {
    combinedequipmentmeters.value = [];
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
  const combinedEquipmentId = currentCombinedEquipment.value.id;
  listMeterCombinedEquipments(pending.meterId, pending.metertype)
    .then((response) => {
      // legacy filter: drop the current combined equipment from the response
      const otherCombinedEquipments =
        response.status === 200
          ? response.data.filter(
              (combinedequipment) => combinedequipment.id !== combinedEquipmentId
            )
          : [];
      if (otherCombinedEquipments.length > 0) {
        pendingConfirm.value = {
          meterId: pending.meterId,
          metertype: pending.metertype,
          isOutput,
          message: buildConfirmMessage(otherCombinedEquipments.map((item) => item.name))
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
function buildConfirmMessage(otherCombinedEquipmentNames) {
  const combinedEquipmentText = t('COMMON.COMBINED_EQUIPMENT');
  return t('SETTING.CONFIRM_BIND_METER_MESSAGE', ['{0}', '{1}', '{2}', '{3}'])
    .replace(/\\"/g, '"')
    .replace('{0}', combinedEquipmentText)
    .replace('{1}', otherCombinedEquipmentNames.join(', '))
    .replace('{2}', combinedEquipmentText)
    .replace('{3}', combinedEquipmentText);
}

function onConfirmBind() {
  const pending = pendingConfirm.value;
  pendingConfirm.value = null;
  if (pending && enabled.value) {
    performBinding(pending.meterId, pending.metertype, pending.isOutput);
  }
}

function performBinding(meterId, metertype, isOutput) {
  const combinedEquipment = currentCombinedEquipment.value;
  if (!combinedEquipment || !combinedEquipment.id) {
    return;
  }
  bindCombinedEquipmentMeter(combinedEquipment.id, metertype, meterId, isOutput)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_METER_SUCCESS'),
        showCloseButton: true
      });
      loadCombinedEquipmentMeters(combinedEquipment.id);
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
  const combinedEquipment = currentCombinedEquipment.value;
  unbindCombinedEquipmentMeter(combinedEquipment.id, metertype, meterId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_METER_SUCCESS'),
        showCloseButton: true
      });
      loadCombinedEquipmentMeters(combinedEquipment.id);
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
    body: t('SETTING.PLEASE_SELECT_COMBINED_EQUIPMENT_FIRST'),
    showCloseButton: true
  });
}

// legacy combinedequipment.tabSelected: re-read the bound list
watch(
  () => props.active,
  (active, previous) => {
    if (active && !previous && currentCombinedEquipment.value && currentCombinedEquipment.value.id) {
      loadCombinedEquipmentMeters(currentCombinedEquipment.value.id);
    }
  }
);

// legacy handleBroadcastCombinedEquipmentChanged
watch(
  () => props.version,
  () => {
    loadCombinedEquipments();
  }
);

onMounted(() => {
  loadMeters();
  loadVirtualMeters();
  loadOfflineMeters();
  loadCombinedEquipments();
});
</script>
