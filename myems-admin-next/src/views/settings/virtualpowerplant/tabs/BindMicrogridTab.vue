<template>
  <div class="panel-body">
    <MeterBindPanel
      :meter-options="virtualpowerplants"
      :selected-meter="currentVirtualPowerPlant"
      :entity-title="t('COMMON.VIRTUAL_POWER_PLANT')"
      :select-label="t('SETTING.SELECT_VIRTUAL_POWER_PLANT')"
      :enabled="true"
      :bound-title="boundTitle"
      :source-title="t('SETTING.SELECT_MICROGRID')"
      source-panel-class="info"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="microgrids"
      @meter-change="onVirtualPowerPlantChange"
      @pair="onPair"
      @unbind="onUnbind"
    >
      <template #source-extra>
        <h5>{{ t('SETTING.MICROGRID_LIST') }}</h5>
      </template>
    </MeterBindPanel>
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import MeterBindPanel from '@/components/MeterBindPanel.vue';
import { useToaster } from '@/composables/useToaster';
import { listMicrogrids } from '@/api/microgrid';
import {
  listVirtualPowerPlants,
  listVirtualPowerPlantMicrogrids,
  bindVirtualPowerPlantMicrogrid,
  unbindVirtualPowerPlantMicrogrid
} from '@/api/virtualpowerplant';

// Bind microgrid tab, a port of virtualpowerplant.html (second uib-tab) +
// VirtualPowerPlantMicrogridController: virtual power plant selector, bound
// microgrid list (drop target / trash to unbind) and the full microgrid list on
// the right. Like the other drag-bind tabs the legacy source list is not
// filtered by the bound ids and no collapse description block exists. The bound
// rows carry title "Virtual Power Plant:{name}".
// Unlike the equipment / microgrid bind controllers, the legacy VPP controller
// does NOT wire DragDropWarningService and has no "select first" guard:
// pairMicrogrid / deleteMicrogridPair read currentVirtualPowerPlant.id
// directly, so a drag before selecting a plant sends an id of undefined and the
// API rejects it with a 400 (surfaced as an error toast). This port keeps that
// behaviour: the panel is always enabled and there is no warning toast.
// active=false -> true re-reads the bound list; version bumps re-read the
// virtual power plant options (legacy handleBroadcastVirtualPowerPlantChanged).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const virtualpowerplants = ref([]);
const microgrids = ref([]);
const virtualpowerplantmicrogrids = ref([]);
const currentVirtualPowerPlant = ref(null);

const boundTitle = computed(
  () => (currentVirtualPowerPlant.value ? currentVirtualPowerPlant.value.name : '') + t('SETTING.N_S_MICROGRID')
);

const bound = computed(() =>
  virtualpowerplantmicrogrids.value.map((microgrid) => ({
    id: microgrid.id,
    name: microgrid.name,
    title: t('COMMON.VIRTUAL_POWER_PLANT') + ':' + microgrid.name
  }))
);

function loadVirtualPowerPlants() {
  const selectedId = currentVirtualPowerPlant.value ? currentVirtualPowerPlant.value.id : null;
  listVirtualPowerPlants()
    .then((response) => {
      virtualpowerplants.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        const updated = virtualpowerplants.value.find((vpp) => vpp.id === selectedId);
        if (updated) {
          currentVirtualPowerPlant.value = updated;
        }
        loadBoundMicrogrids(selectedId);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadMicrogrids() {
  listMicrogrids()
    .then((response) => {
      microgrids.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadBoundMicrogrids(virtualpowerplantId) {
  listVirtualPowerPlantMicrogrids(virtualpowerplantId)
    .then((response) => {
      virtualpowerplantmicrogrids.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onVirtualPowerPlantChange(virtualpowerplant) {
  currentVirtualPowerPlant.value = virtualpowerplant;
  if (virtualpowerplant && virtualpowerplant.id) {
    loadBoundMicrogrids(virtualpowerplant.id);
  } else {
    virtualpowerplantmicrogrids.value = [];
  }
}

// Legacy pairMicrogrid: virtualpowerplantid = currentVirtualPowerPlant.id
// (undefined before a selection, rejected by the API) and microgridid from the
// dragged source row.
function onPair(microgridId) {
  const virtualpowerplantId = currentVirtualPowerPlant.value ? currentVirtualPowerPlant.value.id : undefined;
  bindVirtualPowerPlantMicrogrid(virtualpowerplantId, microgridId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_MICROGRID_SUCCESS'),
        showCloseButton: true
      });
      loadBoundMicrogrids(virtualpowerplantId);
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

function onUnbind(microgridId) {
  const virtualpowerplantId = currentVirtualPowerPlant.value ? currentVirtualPowerPlant.value.id : undefined;
  unbindVirtualPowerPlantMicrogrid(virtualpowerplantId, microgridId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_MICROGRID_SUCCESS'),
        showCloseButton: true
      });
      loadBoundMicrogrids(virtualpowerplantId);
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

watch(
  () => props.active,
  (active, previous) => {
    if (active && !previous && currentVirtualPowerPlant.value && currentVirtualPowerPlant.value.id) {
      loadBoundMicrogrids(currentVirtualPowerPlant.value.id);
    }
  }
);

watch(
  () => props.version,
  () => {
    loadVirtualPowerPlants();
  }
);

onMounted(() => {
  loadMicrogrids();
  loadVirtualPowerPlants();
});
</script>
