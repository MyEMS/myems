<template>
  <div class="panel-body">
    <MeterBindPanel
      :meter-options="energystoragecontainers"
      :selected-meter="currentEnergyStorageContainer"
      :entity-title="t('COMMON.ENERGY_STORAGE_CONTAINER')"
      :select-label="t('SETTING.SELECT_ENERGY_STORAGE_CONTAINER')"
      left-height="600px"
      :enabled="enabled"
      :bound-title="t('SETTING.N_S_DATA_SOURCE')"
      :source-title="t('SETTING.DATA_SOURCE_LIST')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="primary"
      source-height="765px"
      :bound="bound"
      :source="datasources"
      @meter-change="onContainerChange"
      @pair="onPair"
      @unbind="onUnbind"
      @blocked="onBlocked"
    />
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
  listEnergyStorageContainers,
  listEnergyStorageContainerDataSources,
  bindEnergyStorageContainerDataSource,
  unbindEnergyStorageContainerDataSource
} from '@/api/energystoragecontainer';

// Bind data source tab, a port of energystoragecontainer.html (second uib-tab)
// + EnergyStorageContainerDataSourceController: container selector, bound list
// (drop target / trash to unbind) and the data source list on the right.
// Unlike the equipment / microgrid variants the legacy headings carry no
// container name (plain SETTING.N_S_DATA_SOURCE), the bound rows only tooltip
// the data source name, the source panel is panel-primary with btn-primary rows
// and renders no "POINT_LIST"-style h5, and the source list is not filtered by
// the bound ids. There is no collapse description block either. The left select
// sits in a slim-scroll box (600px). Drag is blocked before a container is
// selected (warning toast, body only).
// version bumps re-read the container options (legacy
// handleBroadcastEnergyStorageContainerChanged); there is no tab-selected
// handler, so the bound list is only re-read through the selector.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const energystoragecontainers = ref([]);
const datasources = ref([]);
const energystoragecontainerdatasources = ref([]);
const currentEnergyStorageContainer = ref(null);

const enabled = computed(
  () => Boolean(currentEnergyStorageContainer.value && currentEnergyStorageContainer.value.id)
);

const bound = computed(() =>
  energystoragecontainerdatasources.value.map((energystoragecontainerdatasource) => ({
    id: energystoragecontainerdatasource.id,
    name: energystoragecontainerdatasource.name,
    title: energystoragecontainerdatasource.name
  }))
);

function loadDataSources() {
  listDataSources()
    .then((response) => {
      datasources.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadContainers() {
  const selectedId = currentEnergyStorageContainer.value ? currentEnergyStorageContainer.value.id : null;
  listEnergyStorageContainers()
    .then((response) => {
      energystoragecontainers.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        const updated = energystoragecontainers.value.find((container) => container.id === selectedId);
        if (updated) {
          currentEnergyStorageContainer.value = updated;
        }
        loadBoundDataSources(selectedId);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadBoundDataSources(containerId) {
  listEnergyStorageContainerDataSources(containerId)
    .then((response) => {
      energystoragecontainerdatasources.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onContainerChange(container) {
  currentEnergyStorageContainer.value = container;
  if (container && container.id) {
    loadBoundDataSources(container.id);
  } else {
    energystoragecontainerdatasources.value = [];
  }
}

function onPair(dataSourceId) {
  const container = currentEnergyStorageContainer.value;
  if (!enabled.value || !container) {
    return;
  }
  bindEnergyStorageContainerDataSource(container.id, dataSourceId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_DATASOURCE_SUCCESS'),
        showCloseButton: true
      });
      loadBoundDataSources(container.id);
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
  const container = currentEnergyStorageContainer.value;
  if (!enabled.value || !container) {
    return;
  }
  unbindEnergyStorageContainerDataSource(container.id, dataSourceId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_DATASOURCE_SUCCESS'),
        showCloseButton: true
      });
      loadBoundDataSources(container.id);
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
    body: t('SETTING.PLEASE_SELECT_ENERGY_STORAGE_CONTAINER_FIRST'),
    showCloseButton: true
  });
}

watch(
  () => props.version,
  () => {
    loadContainers();
  }
);

onMounted(() => {
  loadDataSources();
  loadContainers();
});
</script>
