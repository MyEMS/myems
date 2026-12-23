<template>
  <div class="panel-body">
    <MeterBindPanel
      :meter-options="energystoragepowerstations"
      :selected-meter="currentStation"
      :entity-title="t('COMMON.ENERGY_STORAGE_POWER_STATION')"
      :select-label="t('SETTING.SELECT_ENERGY_STORAGE_POWER_STATION')"
      :enabled="true"
      :bound-title="boundTitle"
      :source-title="t('SETTING.SELECT_ENERGY_STORAGE_CONTAINER')"
      source-panel-class="info"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="energystoragecontainers"
      @meter-change="onStationChange"
      @pair="onPair"
      @unbind="onUnbind"
    >
      <template #source-extra>
        <h5>{{ t('SETTING.ENERGY_STORAGE_CONTAINER_LIST') }}</h5>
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
import { listEnergyStorageContainers } from '@/api/energystoragecontainer';
import {
  listEnergyStoragePowerStations,
  listEnergyStoragePowerStationContainers,
  bindEnergyStoragePowerStationContainer,
  unbindEnergyStoragePowerStationContainer
} from '@/api/energystoragepowerstation';

// Bind energy storage container tab, a port of energystoragepowerstation.html
// (second uib-tab) + EnergyStoragePowerStationContainerController: station
// selector, bound container list (drop target / trash to unbind) and the full
// container list on the right. Like the other drag-bind tabs the legacy source
// list is not filtered by the bound ids and there is no collapse description
// block. Bound rows carry title "Energy Storage Power Station:{name}".
// Unlike the microgrid bind controllers, the legacy container controller does
// NOT wire a "select first" guard: pairEnergyStorageContainer /
// deleteEnergyStorageContainerPair read currentEnergyStoragePowerStation.id
// directly, so a drag before selecting a station sends an id of undefined and the
// API rejects it with a 400 (surfaced as an error toast). This port keeps that
// behaviour: the panel is always enabled and there is no warning toast.
// active=false -> true re-reads the bound list; version bumps re-read the station
// options (legacy handleBroadcastEnergyStoragePowerStationChanged).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const energystoragepowerstations = ref([]);
const energystoragecontainers = ref([]);
const stationcontainers = ref([]);
const currentStation = ref(null);

const boundTitle = computed(
  () => (currentStation.value ? currentStation.value.name : '') + t('SETTING.N_S_ENERGY_STORAGE_CONTAINER')
);

const bound = computed(() =>
  stationcontainers.value.map((container) => ({
    id: container.id,
    name: container.name,
    title: t('COMMON.ENERGY_STORAGE_POWER_STATION') + ':' + container.name
  }))
);

function loadStations() {
  const selectedId = currentStation.value ? currentStation.value.id : null;
  listEnergyStoragePowerStations()
    .then((response) => {
      energystoragepowerstations.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        const updated = energystoragepowerstations.value.find((station) => station.id === selectedId);
        if (updated) {
          currentStation.value = updated;
        }
        loadBoundContainers(selectedId);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadContainers() {
  listEnergyStorageContainers()
    .then((response) => {
      energystoragecontainers.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadBoundContainers(stationId) {
  listEnergyStoragePowerStationContainers(stationId)
    .then((response) => {
      stationcontainers.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onStationChange(station) {
  currentStation.value = station;
  if (station && station.id) {
    loadBoundContainers(station.id);
  } else {
    stationcontainers.value = [];
  }
}

// Legacy pairEnergyStorageContainer: station id = currentStation.id (undefined
// before a selection, rejected by the API) and container id from the dragged row.
function onPair(containerId) {
  const stationId = currentStation.value ? currentStation.value.id : undefined;
  bindEnergyStoragePowerStationContainer(stationId, containerId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_ENERGY_STORAGE_CONTAINER_SUCCESS'),
        showCloseButton: true
      });
      loadBoundContainers(stationId);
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

function onUnbind(containerId) {
  const stationId = currentStation.value ? currentStation.value.id : undefined;
  unbindEnergyStoragePowerStationContainer(stationId, containerId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_ENERGY_STORAGE_CONTAINER_SUCCESS'),
        showCloseButton: true
      });
      loadBoundContainers(stationId);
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
    if (active && !previous && currentStation.value && currentStation.value.id) {
      loadBoundContainers(currentStation.value.id);
    }
  }
);

watch(
  () => props.version,
  () => {
    loadStations();
  }
);

onMounted(() => {
  loadContainers();
  loadStations();
});
</script>
