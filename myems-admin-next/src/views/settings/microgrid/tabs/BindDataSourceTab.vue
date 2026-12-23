<template>
  <div class="panel-body">
    <MeterBindPanel
      :meter-options="microgrids"
      :selected-meter="currentMicrogrid"
      :entity-title="t('COMMON.MICROGRID')"
      :select-label="t('SETTING.SELECT_MICROGRID')"
      :enabled="enabled"
      :bound-title="boundTitle"
      :source-title="t('SETTING.DATA_SOURCE_LIST')"
      source-panel-class="info"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="datasources"
      @meter-change="onMicrogridChange"
      @pair="onPair"
      @unbind="onUnbind"
      @blocked="onBlocked"
    >
      <template #source-extra>
        <h5>{{ t('SETTING.DATA_SOURCE_LIST') }}</h5>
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
import { listDataSources } from '@/api/datasource';
import {
  listMicrogrids,
  listMicrogridDataSources,
  bindMicrogridDataSource,
  unbindMicrogridDataSource
} from '@/api/microgrid';

// Bind data source tab, a port of microgrid.html (second uib-tab) +
// MicrogridDataSourceController: microgrid selector, bound list (drop target
// / trash to unbind) and the full data source list on the right. Unlike the
// equipment variant the legacy template does not filter the bound ids out of
// the source list and renders no collapse description, both kept here. The
// bound rows carry title "Microgrid:{datasource name}". Drag is blocked
// before a microgrid is selected (warning toast, body only).
// active=false -> true re-reads the bound list; version bumps re-read the
// microgrid options (legacy handleBroadcastMicrogridChanged).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const microgrids = ref([]);
const datasources = ref([]);
const microgriddatasources = ref([]);
const currentMicrogrid = ref(null);

const enabled = computed(() => Boolean(currentMicrogrid.value && currentMicrogrid.value.id));

const boundTitle = computed(
  () => (currentMicrogrid.value ? currentMicrogrid.value.name : '') + t('SETTING.N_S_DATA_SOURCE')
);

const bound = computed(() =>
  microgriddatasources.value.map((microgriddatasource) => ({
    id: microgriddatasource.id,
    name: microgriddatasource.name,
    title: t('COMMON.MICROGRID') + ':' + microgriddatasource.name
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
        loadBoundDataSources(selectedId);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadDataSources() {
  listDataSources()
    .then((response) => {
      datasources.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadBoundDataSources(microgridId) {
  listMicrogridDataSources(microgridId)
    .then((response) => {
      microgriddatasources.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onMicrogridChange(microgrid) {
  currentMicrogrid.value = microgrid;
  if (microgrid && microgrid.id) {
    loadBoundDataSources(microgrid.id);
  } else {
    microgriddatasources.value = [];
  }
}

function onPair(dataSourceId) {
  const microgrid = currentMicrogrid.value;
  if (!enabled.value || !microgrid) {
    return;
  }
  bindMicrogridDataSource(microgrid.id, dataSourceId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_DATASOURCE_SUCCESS'),
        showCloseButton: true
      });
      loadBoundDataSources(microgrid.id);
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

function onUnbind(dataSourceId) {
  const microgrid = currentMicrogrid.value;
  if (!enabled.value || !microgrid) {
    return;
  }
  unbindMicrogridDataSource(microgrid.id, dataSourceId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_DATASOURCE_SUCCESS'),
        showCloseButton: true
      });
      loadBoundDataSources(microgrid.id);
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
      loadBoundDataSources(currentMicrogrid.value.id);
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
  loadDataSources();
  loadMicrogrids();
});
</script>
