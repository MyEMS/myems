<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('STORE.BIND_SENSOR_DESCRIPTION')"
      :more-text="t('STORE.BIND_SENSOR_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="stores"
      :selected-meter="currentStore"
      :enabled="!!currentStore"
      :entity-title="t('COMMON.STORE')"
      :select-label="t('SETTING.SELECT_STORE')"
      :bound-title="(currentStore ? currentStore.name : '') + t('SETTING.N_S_SENSOR')"
      :source-title="t('SENSOR.SELECT_SENSOR')"
      bound-body-class="maxheight"
      source-panel-class="info"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="source"
      @meter-change="onStoreChange"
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
import CollapseAlert from '@/components/CollapseAlert.vue';
import MeterBindPanel from '@/components/MeterBindPanel.vue';
import { useToaster } from '@/composables/useToaster';
import { listSensors } from '@/api/sensor';
import { listStores, listStoreSensors, bindStoreSensor, unbindStoreSensor } from '@/api/store';

// Bind Sensor tab for store, a port of StoreSensorController.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const stores = ref([]);
const currentStore = ref(null);
const sensors = ref([]);
const storesensors = ref([]);

const bound = computed(() =>
  storesensors.value.map((ss) => ({
    id: ss.id,
    name: ss.name,
    title: t('COMMON.STORE') + ':' + (ss.data_source ? ss.data_source.name : '')
  }))
);

const boundIds = computed(() => new Set(bound.value.map((b) => b.id)));

const source = computed(() =>
  sensors.value
    .filter((s) => !boundIds.value.has(s.id))
    .map((s) => ({ id: s.id, name: s.name }))
);

function loadStores() {
  listStores()
    .then((r) => { stores.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadSensors() {
  listSensors()
    .then((r) => { sensors.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadStoreSensors(sid) {
  listStoreSensors(sid)
    .then((r) => { storesensors.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function onStoreChange(store) {
  currentStore.value = store;
  if (store && store.id) {
    loadStoreSensors(store.id);
  } else {
    storesensors.value = [];
  }
}

function onPair(sensorId) {
  if (!currentStore.value) { onBlocked(); return; }
  bindStoreSensor(currentStore.value.id, sensorId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_SENSOR_SUCCESS'),
        showCloseButton: true
      });
      loadStoreSensors(currentStore.value.id);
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
  if (!currentStore.value) { onBlocked(); return; }
  unbindStoreSensor(currentStore.value.id, sensorId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_SENSOR_SUCCESS'),
        showCloseButton: true
      });
      loadStoreSensors(currentStore.value.id);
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
  toaster.pop({ type: 'warning', body: t('SETTING.PLEASE_SELECT_STORE_FIRST'), showCloseButton: true });
}

watch(() => props.active, (val) => {
  if (val && currentStore.value) loadStoreSensors(currentStore.value.id);
});

watch(() => props.version, () => { loadStores(); });

onMounted(() => {
  loadStores();
  loadSensors();
});
</script>
