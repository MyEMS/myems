<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_POINT_DESCRIPTION')"
      :more-text="t('SETTING.BIND_POINT_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="meters"
      :selected-meter="currentMeter"
      :enabled="enabled"
      :bound-title="boundTitle"
      :source-title="t('SETTING.POINT_LIST')"
      source-panel-class="info"
      source-button-class="info"
      source-height="600px"
      :bound="bound"
      :source="filteredPoints"
      @meter-change="onMeterChange"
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
import { listMeters, listMeterPoints, bindMeterPoint, unbindMeterPoint } from '@/api/meter';
import { listDataSources } from '@/api/datasource';
import { listPointsByDataSource } from '@/api/point';

// Bind point tab, a port of meter.html (second uib-tab) +
// MeterPointController. The left column selects a meter; the middle panel
// lists its bound points (GET /meters/{id}/points) and doubles as the bind
// drop target; the right column lists the points of the selected data source
// minus the bound ids. Drag/drop is blocked until a meter is selected, and
// the legacy DragDropWarningService toast (warning, body only) is reproduced.
// active=false -> true re-reads the bound list and source points, matching
// the legacy meter.tabSelected handler.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const meters = ref([]);
const currentMeter = ref(null);
const meterpoints = ref([]);
const datasources = ref([]);
const currentDataSourceId = ref(null);
const allPoints = ref([]);

const enabled = computed(() => Boolean(currentMeter.value && currentMeter.value.id));

const boundTitle = computed(
  () => (currentMeter.value ? currentMeter.value.name : '') + t('SETTING.N_S_POINT')
);

const bound = computed(() =>
  meterpoints.value.map((meterpoint) => ({
    id: meterpoint.id,
    name: meterpoint.name,
    title: meterpoint.data_source ? 'DataSource:' + meterpoint.data_source.name : ''
  }))
);

const filteredPoints = computed(() => {
  const boundIds = meterpoints.value.map((meterpoint) => String(meterpoint.id));
  return allPoints.value.filter((point) => !boundIds.includes(String(point.id)));
});

function loadMeters() {
  const selectedId = currentMeter.value ? currentMeter.value.id : null;
  listMeters()
    .then((response) => {
      meters.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        // keep the current selection; refresh its bound list and sources
        const updated = meters.value.find((meter) => meter.id === selectedId);
        if (updated) {
          currentMeter.value = updated;
        }
        loadMeterPoints(selectedId);
        if (currentDataSourceId.value) {
          loadPoints(currentDataSourceId.value);
        }
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadMeterPoints(meterId) {
  listMeterPoints(meterId)
    .then((response) => {
      meterpoints.value = response.status === 200 ? response.data : [];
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

function onMeterChange(meter) {
  currentMeter.value = meter;
  if (meter && meter.id) {
    loadMeterPoints(meter.id);
    if (currentDataSourceId.value) {
      loadPoints(currentDataSourceId.value);
    }
  } else {
    meterpoints.value = [];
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
  const meter = currentMeter.value;
  if (!enabled.value || !meter) {
    return;
  }
  bindMeterPoint(meter.id, pointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadMeterPoints(meter.id);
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

function onUnbind(meterpointId) {
  const meter = currentMeter.value;
  if (!enabled.value || !meter) {
    return;
  }
  unbindMeterPoint(meter.id, meterpointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadMeterPoints(meter.id);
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
    body: t('SETTING.PLEASE_SELECT_METER_FIRST'),
    showCloseButton: true
  });
}

// legacy meter.tabSelected: re-read the bound list and the source points
watch(
  () => props.active,
  (active, previous) => {
    if (active && !previous && currentMeter.value && currentMeter.value.id) {
      loadMeterPoints(currentMeter.value.id);
      if (currentDataSourceId.value) {
        loadPoints(currentDataSourceId.value);
      }
    }
  }
);

// legacy handleBroadcastMeterChanged
watch(
  () => props.version,
  () => {
    loadMeters();
    if (currentMeter.value && currentMeter.value.id) {
      loadMeterPoints(currentMeter.value.id);
      if (currentDataSourceId.value) {
        loadPoints(currentDataSourceId.value);
      }
    }
  }
);

onMounted(() => {
  loadDataSources();
  loadMeters();
});
</script>
