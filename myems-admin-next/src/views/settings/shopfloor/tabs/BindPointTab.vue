<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_POINT_DESCRIPTION')"
      :more-text="t('SETTING.BIND_POINT_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="shopfloors"
      :selected-meter="currentShopfloor"
      :enabled="!!currentShopfloor"
      :entity-title="t('COMMON.SHOPFLOOR')"
      :select-label="t('SHOPFLOOR.SELECT_SHOPFLOOR')"
      :bound-title="(currentShopfloor ? currentShopfloor.name : '') + t('SETTING.N_S_POINT')"
      :source-title="t('SETTING.POINT_LIST')"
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
  listShopfloors,
  listShopfloorPoints,
  bindShopfloorPoint,
  unbindShopfloorPoint
} from '@/api/shopfloor';

// Bind Point tab for shopfloor, a port of ShopfloorPointController.
// Data source filter on right panel; points excluded by bound set.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const shopfloors = ref([]);
const currentShopfloor = ref(null);
const datasources = ref([]);
const currentDataSourceId = ref(null);
const points = ref([]);
const shopfloorpoints = ref([]);

const bound = computed(() =>
  shopfloorpoints.value.map((sp) => ({
    id: sp.id,
    name: sp.name,
    title: t('COMMON.SHOPFLOOR') + ':' + (sp.data_source ? sp.data_source.name : '')
  }))
);

const boundIds = computed(() => new Set(bound.value.map((b) => b.id)));

const source = computed(() =>
  points.value
    .filter((p) => !boundIds.value.has(p.id))
    .map((p) => ({ id: p.id, name: p.name }))
);

function loadShopfloors() {
  listShopfloors()
    .then((r) => { shopfloors.value = r.status === 200 ? r.data : []; })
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

function loadShopfloorPoints(sid) {
  listShopfloorPoints(sid)
    .then((r) => { shopfloorpoints.value = r.status === 200 ? r.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function onShopfloorChange(shopfloor) {
  currentShopfloor.value = shopfloor;
  if (shopfloor && shopfloor.id) {
    loadShopfloorPoints(shopfloor.id);
  } else {
    shopfloorpoints.value = [];
  }
}

function onPair(pointId) {
  if (!currentShopfloor.value) { onBlocked(); return; }
  bindShopfloorPoint(currentShopfloor.value.id, pointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadShopfloorPoints(currentShopfloor.value.id);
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
  if (!currentShopfloor.value) { onBlocked(); return; }
  unbindShopfloorPoint(currentShopfloor.value.id, pointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadShopfloorPoints(currentShopfloor.value.id);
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
  if (val && currentShopfloor.value) loadShopfloorPoints(currentShopfloor.value.id);
});

watch(() => props.version, () => { loadShopfloors(); });

onMounted(() => {
  loadShopfloors();
  loadDataSources();
});
</script>
