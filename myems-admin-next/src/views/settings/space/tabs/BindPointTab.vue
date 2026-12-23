<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SPACE.BIND_POINT_DESCRIPTION')"
      :more-text="t('SPACE.BIND_POINT_DESCRIPTION_MORE')"
    />
    <SpaceBindPanel
      :spaces="spaces"
      :selected-space-id="selectedSpaceId"
      :enabled="isSpaceSelected"
      :bound-title="boundTitle"
      :source-title="t('SETTING.POINT')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="sourceItems"
      @space-select="onSpaceSelect"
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
            <label>{{ t('COMMON.DATA_SOURCE') }}</label>
            <select
              v-model.number="currentDataSourceId"
              class="form-control m-b"
              @change="onDataSourceChange"
            >
              <option :value="null">
                {{ t('DATA_SOURCE.SELECT_DATA_SOURCE') }}
              </option>
              <option
                v-for="ds in datasources"
                :key="ds.id"
                :value="ds.id"
              >
                {{ ds.name }}
              </option>
            </select>
          </div>
        </form>
      </template>
    </SpaceBindPanel>
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import SpaceBindPanel from '@/components/SpaceBindPanel.vue';
import { useToaster } from '@/composables/useToaster';
import { listSpaces, listSpaceBound, bindSpaceEntity, unbindSpaceEntity } from '@/api/space';
import { listDataSources, listDataSourcePoints } from '@/api/datasource';

// Bind point tab for the Space page, a port of spacepoint.controller.js.
// A data source select (source-extra slot) filters the source list: points
// are loaded via GET /datasources/{id}/points. Binding uses the generic
// space entity helpers with entityType 'points'.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const spaces = ref([]);
const selectedSpaceId = ref(null);
const datasources = ref([]);
const currentDataSourceId = ref(null);
const points = ref([]);
const boundItems = ref([]);

const isSpaceSelected = computed(() => selectedSpaceId.value != null);

const boundTitle = computed(() => {
  const space = spaces.value.find((s) => s.id === selectedSpaceId.value);
  return (space ? space.name : '') + t('SETTING.N_S_POINT');
});

const bound = computed(() =>
  boundItems.value.map((item) => ({
    id: item.id,
    name: item.name,
    title: item.name
  }))
);

const sourceItems = computed(() => {
  const boundIds = new Set(boundItems.value.map((item) => String(item.id)));
  return points.value
    .filter((pt) => !boundIds.has(String(pt.id)))
    .map((pt) => ({ id: pt.id, name: pt.name }));
});

function loadSpaces() {
  listSpaces()
    .then((res) => { spaces.value = res.status === 200 ? res.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadDataSources() {
  listDataSources()
    .then((res) => { datasources.value = res.status === 200 ? res.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadPoints(dsId) {
  if (dsId == null) {
    points.value = [];
    return;
  }
  listDataSourcePoints(dsId)
    .then((res) => { points.value = res.status === 200 ? res.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function loadBound(spaceId) {
  listSpaceBound(spaceId, 'points')
    .then((res) => { boundItems.value = res.status === 200 ? res.data : []; })
    .catch((err) => { notifyLoadError(err); });
}

function onSpaceSelect(spaceId) {
  selectedSpaceId.value = spaceId;
  if (spaceId != null) {
    loadBound(spaceId);
  } else {
    boundItems.value = [];
  }
}

function onDataSourceChange() {
  loadPoints(currentDataSourceId.value);
}

function onPair(pointId) {
  if (!isSpaceSelected.value) return;
  bindSpaceEntity(selectedSpaceId.value, 'points', pointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadBound(selectedSpaceId.value);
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
  if (!isSpaceSelected.value) return;
  unbindSpaceEntity(selectedSpaceId.value, 'points', pointId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_POINT_SUCCESS'),
        showCloseButton: true
      });
      loadBound(selectedSpaceId.value);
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
    body: t('SETTING.PLEASE_SELECT_SPACE_FIRST'),
    showCloseButton: true
  });
}

watch(
  () => props.active,
  (active, prev) => {
    if (active && !prev && selectedSpaceId.value != null) {
      loadBound(selectedSpaceId.value);
    }
  }
);

watch(
  () => props.version,
  () => {
    loadSpaces();
  }
);

onMounted(() => {
  loadSpaces();
  loadDataSources();
});
</script>
