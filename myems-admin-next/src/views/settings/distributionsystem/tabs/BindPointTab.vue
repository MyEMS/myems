<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('DISTRIBUTION_SYSTEM.BIND_POINT_DESCRIPTION')"
      :more-text="t('DISTRIBUTION_SYSTEM.BIND_POINT_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="circuits"
      :selected-meter="currentCircuit"
      :enabled="!!currentCircuit"
      :entity-title="t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT')"
      :select-label="t('DISTRIBUTION_SYSTEM.SELECT_DISTRIBUTION_CIRCUIT')"
      :bound-title="(currentCircuit ? currentCircuit.name : '') + t('SETTING.N_S_POINT')"
      :source-title="t('SETTING.POINT_LIST')"
      bound-body-class="maxheight"
      source-panel-class="info"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="source"
      @meter-change="onCircuitChange"
      @pair="onPair"
      @unbind="onUnbind"
      @blocked="onBlocked"
    >
      <template #source-extra>
        <div class="form-group">
          <label>{{ t('DATA_SOURCE.SELECT_DATA_SOURCE') }}</label>
          <select
            v-model.number="currentDataSourceId"
            class="form-control m-b"
            @change="loadPoints"
          >
            <option
              v-for="ds in datasources"
              :key="ds.id"
              :value="ds.id"
            >
              {{ ds.name }}
            </option>
          </select>
        </div>
        <h5>{{ t('SETTING.POINT_LIST') }}</h5>
      </template>
    </MeterBindPanel>
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import MeterBindPanel from '@/components/MeterBindPanel.vue';
import { useToaster } from '@/composables/useToaster';
import { listDataSources } from '@/api/datasource';
import { listPointsByDataSource } from '@/api/point';
import {
  listAllCircuits,
  listCircuitPoints,
  bindCircuitPoint,
  unbindCircuitPoint
} from '@/api/distributionsystem';

// Bind Point tab, a port of distributionsystem.html (Bind Point uib-tab) +
// DistributionCircuitPointController.
// Left panel selects a distribution circuit (the list is prefixed with its
// distribution system name, like the legacy getAllDistributionCircuits), right
// panel filters points by data source, drag binds / trash unbinds. Reuses the
// shared MeterBindPanel drag-drop component. Watches "version" (circuitVersion)
// so a circuit CRUD reloads the circuit select (handleBroadcastDistribution-
// CircuitChanged).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const circuits = ref([]);
const currentCircuit = ref(null);
const datasources = ref([]);
const currentDataSourceId = ref(null);
const points = ref([]);
const circuitpoints = ref([]);

const bound = computed(() =>
  circuitpoints.value.map((cp) => ({
    id: cp.id,
    name: cp.name,
    title: 'DataSource:' + (cp.data_source ? cp.data_source.name : '')
  }))
);

const boundIds = computed(() => new Set(bound.value.map((b) => b.id)));

const source = computed(() =>
  points.value
    .filter((p) => !boundIds.value.has(p.id))
    .map((p) => ({ id: p.id, name: p.name }))
);

function loadCircuits() {
  const selectedId = currentCircuit.value ? currentCircuit.value.id : null;
  listAllCircuits()
    .then((response) => {
      circuits.value = response.status === 200 ? response.data : [];
      circuits.value.forEach((c) => {
        c.name = (c.distribution_system ? c.distribution_system.name + '/' : '') + c.name;
      });
      if (selectedId !== null) {
        currentCircuit.value = circuits.value.find((item) => item.id === selectedId) || null;
        if (currentCircuit.value) loadCircuitPoints(currentCircuit.value.id);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadDataSources() {
  listDataSources()
    .then((response) => {
      if (response.status === 200) {
        datasources.value = response.data;
        if (datasources.value.length > 0 && !currentDataSourceId.value) {
          currentDataSourceId.value = datasources.value[0].id;
          loadPoints();
        }
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadPoints() {
  if (!currentDataSourceId.value) {
    points.value = [];
    return;
  }
  listPointsByDataSource(currentDataSourceId.value)
    .then((response) => {
      points.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadCircuitPoints(circuitId) {
  listCircuitPoints(circuitId)
    .then((response) => {
      circuitpoints.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onCircuitChange(circuit) {
  currentCircuit.value = circuit;
  if (circuit && circuit.id) {
    loadCircuitPoints(circuit.id);
  } else {
    circuitpoints.value = [];
  }
}

function onPair(pointId) {
  if (!currentCircuit.value) {
    onBlocked();
    return;
  }
  bindCircuitPoint(currentCircuit.value.id, pointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadCircuitPoints(currentCircuit.value.id);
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

function onUnbind(pointId) {
  if (!currentCircuit.value) {
    onBlocked();
    return;
  }
  unbindCircuitPoint(currentCircuit.value.id, pointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadCircuitPoints(currentCircuit.value.id);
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

function onBlocked() {
  toaster.pop({
    type: 'warning',
    body: t('SETTING.PLEASE_SELECT_DISTRIBUTION_CIRCUIT_FIRST'),
    showCloseButton: true
  });
}

watch(() => props.active, (val) => {
  if (val && currentCircuit.value) loadCircuitPoints(currentCircuit.value.id);
});

watch(() => props.version, () => {
  loadCircuits();
});

onMounted(() => {
  loadCircuits();
  loadDataSources();
});
</script>
