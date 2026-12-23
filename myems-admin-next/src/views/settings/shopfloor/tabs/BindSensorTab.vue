<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_SENSOR_DESCRIPTION')"
      :more-text="t('SETTING.BIND_SENSOR_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="shopfloors"
      :selected-meter="currentShopfloor"
      :enabled="!!currentShopfloor"
      :entity-title="t('COMMON.SHOPFLOOR')"
      :select-label="t('SHOPFLOOR.SELECT_SHOPFLOOR')"
      :bound-title="(currentShopfloor ? currentShopfloor.name : '') + t('SETTING.N_S_SENSOR')"
      :source-title="t('SENSOR.SELECT_SENSOR')"
      bound-body-class="maxheight"
      source-panel-class="info"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="source"
      @meter-change="onShopfloorChange"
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
import {
  listShopfloors,
  listShopfloorSensors,
  bindShopfloorSensor,
  unbindShopfloorSensor
} from '@/api/shopfloor';

// Bind Sensor tab for shopfloor, a port of ShopfloorSensorController.
// Unlike store, the description keys live in the SETTING namespace.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const shopfloors = ref([]);
const currentShopfloor = ref(null);
const sensors = ref([]);
const shopfloorsensors = ref([]);

const bound = computed(() =>
  shopfloorsensors.value.map((ss) => ({
    id: ss.id,
    name: ss.name,
    title: t('COMMON.SHOPFLOOR') + ':' + (ss.data_source ? ss.data_source.name : '')
  }))
);

const boundIds = computed(() => new Set(bound.value.map((b) => b.id)));

const source = computed(() =>
  sensors.value
    .filter((s) => !boundIds.value.has(s.id))
    .map((s) => ({ id: s.id, name: s.name }))
);

function loadShopfloors() {
  listShopfloors()
    .then((r) => { shopfloors.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadSensors() {
  listSensors()
    .then((r) => { sensors.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadShopfloorSensors(sid) {
  listShopfloorSensors(sid)
    .then((r) => { shopfloorsensors.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function onShopfloorChange(shopfloor) {
  currentShopfloor.value = shopfloor;
  if (shopfloor && shopfloor.id) {
    loadShopfloorSensors(shopfloor.id);
  } else {
    shopfloorsensors.value = [];
  }
}

function onPair(sensorId) {
  if (!currentShopfloor.value) { onBlocked(); return; }
  bindShopfloorSensor(currentShopfloor.value.id, sensorId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_SENSOR_SUCCESS'),
        showCloseButton: true
      });
      loadShopfloorSensors(currentShopfloor.value.id);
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
  if (!currentShopfloor.value) { onBlocked(); return; }
  unbindShopfloorSensor(currentShopfloor.value.id, sensorId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_SENSOR_SUCCESS'),
        showCloseButton: true
      });
      loadShopfloorSensors(currentShopfloor.value.id);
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
  toaster.pop({ type: 'warning', body: t('SETTING.PLEASE_SELECT_SHOPFLOOR_FIRST'), showCloseButton: true });
}

watch(() => props.active, (val) => {
  if (val && currentShopfloor.value) loadShopfloorSensors(currentShopfloor.value.id);
});

watch(() => props.version, () => { loadShopfloors(); });

onMounted(() => {
  loadShopfloors();
  loadSensors();
});
</script>
