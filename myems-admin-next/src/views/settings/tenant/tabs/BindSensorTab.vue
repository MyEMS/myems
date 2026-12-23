<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('TENANT.BIND_SENSOR_DESCRIPTION')"
      :more-text="t('TENANT.BIND_SENSOR_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="tenants"
      :selected-meter="currentTenant"
      :enabled="!!currentTenant"
      :entity-title="t('COMMON.TENANT')"
      :select-label="t('SETTING.SELECT_TENANT')"
      :bound-title="(currentTenant ? currentTenant.name : '') + t('SETTING.N_S_SENSOR')"
      :source-title="t('SENSOR.SELECT_SENSOR')"
      bound-body-class="maxheight"
      source-panel-class="info"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="source"
      @meter-change="onTenantChange"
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
import { listTenants, listTenantSensors, bindTenantSensor, unbindTenantSensor } from '@/api/tenant';

// Bind Sensor tab for tenant, a port of TenantSensorController.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const tenants = ref([]);
const currentTenant = ref(null);
const sensors = ref([]);
const tenantsensors = ref([]);

const bound = computed(() =>
  tenantsensors.value.map((ts) => ({
    id: ts.id,
    name: ts.name,
    title: t('COMMON.TENANT') + ':' + (ts.data_source ? ts.data_source.name : '')
  }))
);

const boundIds = computed(() => new Set(bound.value.map((b) => b.id)));

const source = computed(() =>
  sensors.value
    .filter((s) => !boundIds.value.has(s.id))
    .map((s) => ({ id: s.id, name: s.name }))
);

function loadTenants() {
  listTenants()
    .then((r) => { tenants.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadSensors() {
  listSensors()
    .then((r) => { sensors.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadTenantSensors(tid) {
  listTenantSensors(tid)
    .then((r) => { tenantsensors.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function onTenantChange(tenant) {
  currentTenant.value = tenant;
  if (tenant && tenant.id) {
    loadTenantSensors(tenant.id);
  } else {
    tenantsensors.value = [];
  }
}

function onPair(sensorId) {
  if (!currentTenant.value) { onBlocked(); return; }
  bindTenantSensor(currentTenant.value.id, sensorId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_SENSOR_SUCCESS'),
        showCloseButton: true
      });
      loadTenantSensors(currentTenant.value.id);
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
  if (!currentTenant.value) { onBlocked(); return; }
  unbindTenantSensor(currentTenant.value.id, sensorId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_SENSOR_SUCCESS'),
        showCloseButton: true
      });
      loadTenantSensors(currentTenant.value.id);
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
  toaster.pop({ type: 'warning', body: t('SETTING.PLEASE_SELECT_TENANT_FIRST'), showCloseButton: true });
}

watch(() => props.active, (val) => {
  if (val && currentTenant.value) loadTenantSensors(currentTenant.value.id);
});

watch(() => props.version, () => { loadTenants(); });

onMounted(() => {
  loadTenants();
  loadSensors();
});
</script>
