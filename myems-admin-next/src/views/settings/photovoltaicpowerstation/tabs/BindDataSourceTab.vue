<template>
  <div class="panel-body">
    <MeterBindPanel
      :meter-options="photovoltaicpowerstations"
      :selected-meter="currentStation"
      :entity-title="t('COMMON.PHOTOVOLTAIC_POWER_STATION')"
      :select-label="t('SETTING.SELECT_PHOTOVOLTAIC_POWER_STATION')"
      :enabled="true"
      :bound-title="boundTitle"
      :source-title="t('SETTING.DATA_SOURCE_LIST')"
      source-panel-class="info"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="datasources"
      @meter-change="onStationChange"
      @pair="onPair"
      @unbind="onUnbind"
    >
      <template #source-extra>
        <h5>{{ t('SETTING.DATA_SOURCE_LIST') }}</h5>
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
import { listDataSources } from '@/api/datasource';
import {
  listPhotovoltaicPowerStations,
  listPhotovoltaicPowerStationDataSources,
  bindPhotovoltaicPowerStationDataSource,
  unbindPhotovoltaicPowerStationDataSource
} from '@/api/photovoltaicpowerstation';

// Bind data source tab, a port of photovoltaicpowerstation.html (second
// uib-tab) + PhotovoltaicPowerStationDataSourceController: station selector,
// bound data source list (drop target / trash to unbind) and the full data
// source list on the right (panel heading + h5 both SETTING.DATA_SOURCE_LIST).
// Like the other unguarded bind tabs the legacy source list is not filtered by
// the bound ids and there is no collapse description block. Bound rows carry
// title "Photovoltaic Power Station:{name}". The legacy controller does NOT
// wire a "select first" guard: pairDataSource / deleteDataSourcePair read
// currentPhotovoltaicPowerStation.id directly, so a drag before selecting a
// station sends an id of undefined and the API rejects it with a 400 (surfaced
// as an error toast). This port keeps that behaviour: the panel is always
// enabled and there is no warning toast. active=false -> true re-reads the
// bound list; version bumps re-read the station options (legacy
// handleBroadcastPhotovoltaicPowerStationChanged).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const photovoltaicpowerstations = ref([]);
const datasources = ref([]);
const stationdatasources = ref([]);
const currentStation = ref(null);

const boundTitle = computed(
  () => (currentStation.value ? currentStation.value.name : '') + t('SETTING.N_S_DATA_SOURCE')
);

const bound = computed(() =>
  stationdatasources.value.map((datasource) => ({
    id: datasource.id,
    name: datasource.name,
    title: t('COMMON.PHOTOVOLTAIC_POWER_STATION') + ':' + datasource.name
  }))
);

function loadStations() {
  const selectedId = currentStation.value ? currentStation.value.id : null;
  listPhotovoltaicPowerStations()
    .then((response) => {
      photovoltaicpowerstations.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        const updated = photovoltaicpowerstations.value.find((station) => station.id === selectedId);
        if (updated) {
          currentStation.value = updated;
        }
        loadBoundDataSources(selectedId);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadDataSources() {
  listDataSources()
    .then((response) => {
      datasources.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadBoundDataSources(stationId) {
  listPhotovoltaicPowerStationDataSources(stationId)
    .then((response) => {
      stationdatasources.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onStationChange(station) {
  currentStation.value = station;
  if (station && station.id) {
    loadBoundDataSources(station.id);
  } else {
    stationdatasources.value = [];
  }
}

// Legacy pairDataSource: station id = currentStation.id (undefined before a
// selection, rejected by the API) and data source id from the dragged row.
function onPair(dataSourceId) {
  const stationId = currentStation.value ? currentStation.value.id : undefined;
  bindPhotovoltaicPowerStationDataSource(stationId, dataSourceId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_DATASOURCE_SUCCESS'),
        showCloseButton: true
      });
      loadBoundDataSources(stationId);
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

function onUnbind(dataSourceId) {
  const stationId = currentStation.value ? currentStation.value.id : undefined;
  unbindPhotovoltaicPowerStationDataSource(stationId, dataSourceId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_DATASOURCE_SUCCESS'),
        showCloseButton: true
      });
      loadBoundDataSources(stationId);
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
      loadBoundDataSources(currentStation.value.id);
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
  loadDataSources();
  loadStations();
});
</script>
