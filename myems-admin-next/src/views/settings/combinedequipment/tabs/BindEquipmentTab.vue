<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('COMBINED_EQUIPMENT.BIND_EQUIPMENT_DESCRIPTION')"
      :more-text="t('COMBINED_EQUIPMENT.BIND_EQUIPMENT_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="combinedequipments"
      :selected-meter="currentCombinedEquipment"
      :entity-title="t('COMMON.COMBINED_EQUIPMENT')"
      :select-label="t('COMBINED_EQUIPMENT.SELECT_COMBINED_EQUIPMENT')"
      :enabled="enabled"
      :bound-title="boundTitle"
      :source-title="t('COMBINED_EQUIPMENT.EQUIPMENT_LIST')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="sourceEquipments"
      @meter-change="onCombinedEquipmentChange"
      @pair="onPair"
      @unbind="onUnbind"
      @blocked="onBlocked"
    />
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import MeterBindPanel from '@/components/MeterBindPanel.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listCombinedEquipments,
  listCombinedEquipmentsEquipments,
  bindCombinedEquipmentEquipment,
  unbindCombinedEquipmentEquipment
} from '@/api/combinedequipment';
import { listEquipments } from '@/api/equipment';

// Bind equipment tab, a port of combinedequipment.html (second uib-tab) +
// CombinedEquipmentEquipmentController. The middle panel lists the equipments
// bound to the selected combined equipment (GET
// /combinedequipments/{id}/equipments) and doubles as the bind drop target;
// the right column lists every equipment minus the bound ids (the legacy
// getAllEquipments filtered the already-bound rows out at load time).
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
const equipments = ref([]);
const combinedequipmentequipments = ref([]);
const currentCombinedEquipment = ref(null);

const enabled = computed(
  () => Boolean(currentCombinedEquipment.value && currentCombinedEquipment.value.id)
);

const boundTitle = computed(
  () =>
    (currentCombinedEquipment.value ? currentCombinedEquipment.value.name : '') +
    t('COMBINED_EQUIPMENT.N_S_EQUIPMENT')
);

const bound = computed(() =>
  combinedequipmentequipments.value.map((combinedequipmentequipment) => ({
    id: combinedequipmentequipment.id,
    name: combinedequipmentequipment.name,
    title: combinedequipmentequipment.name
  }))
);

// legacy getAllEquipments: the source list excludes the currently bound ids
const sourceEquipments = computed(() => {
  const boundIds = combinedequipmentequipments.value.map((combinedequipmentequipment) =>
    String(combinedequipmentequipment.id)
  );
  return equipments.value
    .filter((equipment) => !boundIds.includes(String(equipment.id)))
    .map((equipment) => ({ id: equipment.id, name: equipment.name }));
});

function loadCombinedEquipments() {
  const selectedId = currentCombinedEquipment.value ? currentCombinedEquipment.value.id : null;
  listCombinedEquipments()
    .then((response) => {
      combinedequipments.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        // keep the current selection; refresh its bound equipment list
        const updated = combinedequipments.value.find(
          (combinedequipment) => combinedequipment.id === selectedId
        );
        if (updated) {
          currentCombinedEquipment.value = updated;
        }
        loadCombinedEquipmentEquipments(selectedId);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadEquipments() {
  listEquipments()
    .then((response) => {
      equipments.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

// legacy getEquipmentsByCombinedEquipmentID: refresh the bound rows and then
// re-read the (filtered) equipment source list.
function loadCombinedEquipmentEquipments(combinedEquipmentId) {
  listCombinedEquipmentsEquipments(combinedEquipmentId)
    .then((response) => {
      combinedequipmentequipments.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onCombinedEquipmentChange(combinedEquipment) {
  currentCombinedEquipment.value = combinedEquipment;
  if (combinedEquipment && combinedEquipment.id) {
    loadCombinedEquipmentEquipments(combinedEquipment.id);
  } else {
    combinedequipmentequipments.value = [];
  }
}

function onPair(equipmentId) {
  const combinedEquipment = currentCombinedEquipment.value;
  if (!enabled.value || !combinedEquipment) {
    return;
  }
  bindCombinedEquipmentEquipment(combinedEquipment.id, equipmentId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_EQUIPMENT_SUCCESS'),
        showCloseButton: true
      });
      loadCombinedEquipmentEquipments(combinedEquipment.id);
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

function onUnbind(equipmentId) {
  const combinedEquipment = currentCombinedEquipment.value;
  if (!enabled.value || !combinedEquipment) {
    return;
  }
  unbindCombinedEquipmentEquipment(combinedEquipment.id, equipmentId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_EQUIPMENT_SUCCESS'),
        showCloseButton: true
      });
      // legacy refreshes the bound rows and the equipment list after unbind
      loadCombinedEquipmentEquipments(combinedEquipment.id);
      loadEquipments();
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
      loadCombinedEquipmentEquipments(currentCombinedEquipment.value.id);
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
  loadEquipments();
  loadCombinedEquipments();
});
</script>
