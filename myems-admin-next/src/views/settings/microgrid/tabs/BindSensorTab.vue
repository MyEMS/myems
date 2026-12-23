<template>
  <div class="panel-body">
    <MeterBindPanel
      :meter-options="microgrids"
      :selected-meter="currentMicrogrid"
      :entity-title="t('COMMON.MICROGRID')"
      :select-label="t('SETTING.SELECT_MICROGRID')"
      :enabled="enabled"
      :bound-title="boundTitle"
      :source-title="t('SENSOR.SELECT_SENSOR')"
      source-panel-class="info"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="sensors"
      @meter-change="onMicrogridChange"
      @pair="onPair"
      @unbind="onUnbind"
      @blocked="onBlocked"
    >
      <template #source-extra>
        <h5>{{ t('SETTING.SENSOR_LIST') }}</h5>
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
import { listSensors } from '@/api/sensor';
import {
  listMicrogrids,
  listMicrogridSensors,
  bindMicrogridSensor,
  unbindMicrogridSensor
} from '@/api/microgrid';

// Bind sensor tab, a port of microgrid.html (tenth uib-tab) +
// MicrogridSensorController: same layout as the data source tab but the
// source column is titled SENSOR.SELECT_SENSOR with an h5 SETTING.SENSOR_LIST
// inside, and the source list is not filtered (legacy behaviour). The bound
// rows carry title "Microgrid:{sensor.data_source.name}" as in the legacy
// markup.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const microgrids = ref([]);
const sensors = ref([]);
const microgridsensors = ref([]);
const currentMicrogrid = ref(null);

const enabled = computed(() => Boolean(currentMicrogrid.value && currentMicrogrid.value.id));

const boundTitle = computed(
  () => (currentMicrogrid.value ? currentMicrogrid.value.name : '') + t('SETTING.N_S_SENSOR')
);

const bound = computed(() =>
  microgridsensors.value.map((microgridsensor) => ({
    id: microgridsensor.id,
    name: microgridsensor.name,
    title: t('COMMON.MICROGRID') + ':' + (microgridsensor.data_source ? microgridsensor.data_source.name : '')
  }))
);

function loadMicrogrids() {
  const selectedId = currentMicrogrid.value ? currentMicrogrid.value.id : null;
  listMicrogrids()
    .then((response) => {
      microgrids.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        const updated = microgrids.value.find((microgrid) => microgrid.id === selectedId);
        if (updated) {
          currentMicrogrid.value = updated;
        }
        loadBoundSensors(selectedId);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadSensors() {
  listSensors()
    .then((response) => {
      sensors.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadBoundSensors(microgridId) {
  listMicrogridSensors(microgridId)
    .then((response) => {
      microgridsensors.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onMicrogridChange(microgrid) {
  currentMicrogrid.value = microgrid;
  if (microgrid && microgrid.id) {
    loadBoundSensors(microgrid.id);
  } else {
    microgridsensors.value = [];
  }
}

function onPair(sensorId) {
  const microgrid = currentMicrogrid.value;
  if (!enabled.value || !microgrid) {
    return;
  }
  bindMicrogridSensor(microgrid.id, sensorId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_SENSOR_SUCCESS'),
        showCloseButton: true
      });
      loadBoundSensors(microgrid.id);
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

function onUnbind(sensorId) {
  const microgrid = currentMicrogrid.value;
  if (!enabled.value || !microgrid) {
    return;
  }
  unbindMicrogridSensor(microgrid.id, sensorId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_SENSOR_SUCCESS'),
        showCloseButton: true
      });
      loadBoundSensors(microgrid.id);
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
    body: t('SETTING.PLEASE_SELECT_MICROGRID_FIRST'),
    showCloseButton: true
  });
}

watch(
  () => props.active,
  (active, previous) => {
    if (active && !previous && currentMicrogrid.value && currentMicrogrid.value.id) {
      loadBoundSensors(currentMicrogrid.value.id);
    }
  }
);

watch(
  () => props.version,
  () => {
    loadMicrogrids();
  }
);

onMounted(() => {
  loadSensors();
  loadMicrogrids();
});
</script>
