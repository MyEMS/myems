<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_POINT_DESCRIPTION')"
      :more-text="t('SETTING.BIND_POINT_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="sensors"
      :selected-meter="currentSensor"
      :entity-title="t('COMMON.SENSOR')"
      :select-label="t('SENSOR.SELECT_SENSOR')"
      left-height="600px"
      :enabled="enabled"
      :bound-title="boundTitle"
      :source-title="t('SETTING.POINT_LIST')"
      source-panel-class="info"
      source-button-class="info"
      source-height="600px"
      :bound="bound"
      :source="filteredPoints"
      @meter-change="onSensorChange"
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
            <label>{{ t('DATA_SOURCE.SELECT_DATA_SOURCE') }}</label>
            <select
              v-model.number="currentDataSourceId"
              class="form-control"
              @change="onDataSourceChange"
            >
              <option
                :value="null"
                disabled
              >
                {{ t('COMMON.PLACEHOLDER') }}
              </option>
              <option
                v-for="dataSource in datasources"
                :key="dataSource.id"
                :value="dataSource.id"
              >
                {{ dataSource.name }}
              </option>
            </select>
          </div>
        </form>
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
import { listSensors, listSensorPoints, bindSensorPoint, unbindSensorPoint } from '@/api/sensor';
import { listDataSources } from '@/api/datasource';
import { listPointsByDataSource } from '@/api/point';

// Bind point tab, a port of sensor.html (second uib-tab) +
// SensorPointController. The left column selects a sensor; the middle panel
// lists its bound points (GET /sensors/{id}/points) and doubles as the bind
// drop target; the right column lists the points of the selected data source
// minus the bound ids. Drag/drop is blocked until a sensor is selected, and
// the legacy DragDropWarningService toast (warning, body only) is reproduced.
// active=false -> true re-reads the bound list and source points, matching
// the legacy sensor.tabSelected handler.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const sensors = ref([]);
const currentSensor = ref(null);
const sensorpoints = ref([]);
const datasources = ref([]);
const currentDataSourceId = ref(null);
const allPoints = ref([]);

const enabled = computed(() => Boolean(currentSensor.value && currentSensor.value.id));

const boundTitle = computed(
  () => (currentSensor.value ? currentSensor.value.name : '') + t('SETTING.N_S_POINT')
);

const bound = computed(() =>
  sensorpoints.value.map((sensorpoint) => ({
    id: sensorpoint.id,
    name: sensorpoint.name,
    title: sensorpoint.data_source ? 'DataSource:' + sensorpoint.data_source.name : ''
  }))
);

const filteredPoints = computed(() => {
  const boundIds = sensorpoints.value.map((sensorpoint) => String(sensorpoint.id));
  return allPoints.value.filter((point) => !boundIds.includes(String(point.id)));
});

function loadSensors() {
  const selectedId = currentSensor.value ? currentSensor.value.id : null;
  listSensors()
    .then((response) => {
      sensors.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        // keep the current selection; refresh its bound list and sources
        const updated = sensors.value.find((sensor) => sensor.id === selectedId);
        if (updated) {
          currentSensor.value = updated;
        }
        loadSensorPoints(selectedId);
        if (currentDataSourceId.value) {
          loadPoints(currentDataSourceId.value);
        }
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadSensorPoints(sensorId) {
  listSensorPoints(sensorId)
    .then((response) => {
      sensorpoints.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadDataSources() {
  listDataSources()
    .then((response) => {
      datasources.value = response.status === 200 ? response.data : [];
      if (datasources.value.length > 0) {
        currentDataSourceId.value = datasources.value[0].id;
        loadPoints(currentDataSourceId.value);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadPoints(dataSourceId) {
  listPointsByDataSource(dataSourceId)
    .then((response) => {
      allPoints.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onSensorChange(sensor) {
  currentSensor.value = sensor;
  if (sensor && sensor.id) {
    loadSensorPoints(sensor.id);
    if (currentDataSourceId.value) {
      loadPoints(currentDataSourceId.value);
    }
  } else {
    sensorpoints.value = [];
  }
}

function onDataSourceChange(event) {
  const id = event.target.value === '' ? null : Number(event.target.value);
  currentDataSourceId.value = id;
  if (id) {
    loadPoints(id);
  }
}

function onPair(pointId) {
  const sensor = currentSensor.value;
  if (!enabled.value || !sensor) {
    return;
  }
  bindSensorPoint(sensor.id, pointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadSensorPoints(sensor.id);
      if (currentDataSourceId.value) {
        loadPoints(currentDataSourceId.value);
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

function onUnbind(sensorpointId) {
  const sensor = currentSensor.value;
  if (!enabled.value || !sensor) {
    return;
  }
  unbindSensorPoint(sensor.id, sensorpointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadSensorPoints(sensor.id);
      if (currentDataSourceId.value) {
        loadPoints(currentDataSourceId.value);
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

// legacy DragDropWarningService.showWarning: warning toast without a title
function onBlocked() {
  toaster.pop({
    type: 'warning',
    body: t('SETTING.PLEASE_SELECT_SENSOR_FIRST'),
    showCloseButton: true
  });
}

// legacy sensor.tabSelected: re-read the bound list and the source points
watch(
  () => props.active,
  (active, previous) => {
    if (active && !previous && currentSensor.value && currentSensor.value.id) {
      loadSensorPoints(currentSensor.value.id);
      if (currentDataSourceId.value) {
        loadPoints(currentDataSourceId.value);
      }
    }
  }
);

// legacy handleBroadcastSensorChanged
watch(
  () => props.version,
  () => {
    loadSensors();
    if (currentSensor.value && currentSensor.value.id) {
      loadSensorPoints(currentSensor.value.id);
      if (currentDataSourceId.value) {
        loadPoints(currentDataSourceId.value);
      }
    }
  }
);

onMounted(() => {
  loadDataSources();
  loadSensors();
});
</script>
