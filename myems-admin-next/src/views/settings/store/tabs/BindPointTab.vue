<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('STORE.BIND_POINT_DESCRIPTION')"
      :more-text="t('STORE.BIND_POINT_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="stores"
      :selected-meter="currentStore"
      :enabled="!!currentStore"
      :entity-title="t('COMMON.STORE')"
      :select-label="t('SETTING.SELECT_STORE')"
      :bound-title="(currentStore ? currentStore.name : '') + t('SETTING.N_S_POINT')"
      :source-title="t('SETTING.POINT_LIST')"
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
import { listStores, listStorePoints, bindStorePoint, unbindStorePoint } from '@/api/store';

// Bind Point tab for store, a port of StorePointController.
// Data source filter on right panel; points excluded by bound set.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const stores = ref([]);
const currentStore = ref(null);
const datasources = ref([]);
const currentDataSourceId = ref(null);
const points = ref([]);
const storepoints = ref([]);

const bound = computed(() =>
  storepoints.value.map((sp) => ({
    id: sp.id,
    name: sp.name,
    title: t('COMMON.STORE') + ':' + (sp.data_source ? sp.data_source.name : '')
  }))
);

const boundIds = computed(() => new Set(bound.value.map((b) => b.id)));

const source = computed(() =>
  points.value
    .filter((p) => !boundIds.value.has(p.id))
    .map((p) => ({ id: p.id, name: p.name }))
);

function loadStores() {
  listStores()
    .then((r) => { stores.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadDataSources() {
  listDataSources()
    .then((r) => {
      if (r.status === 200) {
        datasources.value = r.data;
        if (datasources.value.length > 0 && !currentDataSourceId.value) {
          currentDataSourceId.value = datasources.value[0].id;
          loadPoints();
        }
      }
    })
    .catch((err) => { notifyLoadError(err); });
}

function loadPoints() {
  if (!currentDataSourceId.value) {
    points.value = [];
    return;
  }
  listPointsByDataSource(currentDataSourceId.value)
    .then((r) => { points.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadStorePoints(sid) {
  listStorePoints(sid)
    .then((r) => { storepoints.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function onStoreChange(store) {
  currentStore.value = store;
  if (store && store.id) {
    loadStorePoints(store.id);
  } else {
    storepoints.value = [];
  }
}

function onPair(pointId) {
  if (!currentStore.value) { onBlocked(); return; }
  bindStorePoint(currentStore.value.id, pointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadStorePoints(currentStore.value.id);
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
  if (!currentStore.value) { onBlocked(); return; }
  unbindStorePoint(currentStore.value.id, pointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadStorePoints(currentStore.value.id);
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
  if (val && currentStore.value) loadStorePoints(currentStore.value.id);
});

watch(() => props.version, () => { loadStores(); });

onMounted(() => {
  loadStores();
  loadDataSources();
});
</script>
