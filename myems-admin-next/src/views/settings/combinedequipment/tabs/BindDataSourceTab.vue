<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_DATA_SOURCE_DESCRIPTION')"
      :more-text="t('SETTING.BIND_DATA_SOURCE_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="combinedequipments"
      :selected-meter="currentCombinedEquipment"
      :entity-title="t('COMMON.COMBINED_EQUIPMENT')"
      :select-label="t('COMBINED_EQUIPMENT.SELECT_COMBINED_EQUIPMENT')"
      :enabled="enabled"
      :bound-title="boundTitle"
      :source-title="t('SETTING.DATA_SOURCE_LIST')"
      source-panel-class="info"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="filteredDataSources"
      @meter-change="onCombinedEquipmentChange"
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
import CollapseAlert from '@/components/CollapseAlert.vue';
import MeterBindPanel from '@/components/MeterBindPanel.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listCombinedEquipments,
  listCombinedEquipmentDataSources,
  bindCombinedEquipmentDataSource,
  unbindCombinedEquipmentDataSource
} from '@/api/combinedequipment';
import { listDataSources } from '@/api/datasource';

// Bind data source tab, a port of combinedequipment.html (fourth uib-tab) +
// CombinedEquipmentDataSourceController. The middle panel lists the data
// sources bound to the selected combined equipment (GET
// /combinedequipments/{id}/datasources, the legacy panel body has no
// maxheight class here) and doubles as the bind drop target; the right
// column (panel-info with a repeated DATA_SOURCE_LIST h5) lists every data
// source minus the bound ids. The legacy controller also sent the API-KEY
// header on these calls, but the Vue http client authenticates with
// User-UUID/Token only (the API key is not part of the session model), so it
// is omitted.
// Every successful bind/unbind broadcasts
// handleBroadcastCombinedEquipmentDataSourceChanged with the current id so
// the bind parameter tab re-reads its datasource points; that broadcast is
// forwarded through emit("datasource-changed").
// Drag/drop is blocked until a combined equipment is selected, with the
// legacy DragDropWarningService toast (warning, body only).
// active=false -> true re-reads the bound list, matching the legacy
// combinedequipment.tabSelected handler.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const emit = defineEmits(['datasource-changed']);

const { t } = useI18n();
const toaster = useToaster();

const combinedequipments = ref([]);
const datasources = ref([]);
const combinedequipmentdatasources = ref([]);
const currentCombinedEquipment = ref(null);

const enabled = computed(
  () => Boolean(currentCombinedEquipment.value && currentCombinedEquipment.value.id)
);

const boundTitle = computed(
  () =>
    (currentCombinedEquipment.value ? currentCombinedEquipment.value.name : '') +
    t('SETTING.N_S_DATA_SOURCE')
);

const bound = computed(() =>
  combinedequipmentdatasources.value.map((combinedequipmentdatasource) => ({
    id: combinedequipmentdatasource.id,
    name: combinedequipmentdatasource.name,
    title: t('COMMON.COMBINED_EQUIPMENT') + ':' + combinedequipmentdatasource.name
  }))
);

// legacy filterAvailableDataSources: exclude the bound ids from the source list
const filteredDataSources = computed(() => {
  const boundIds = combinedequipmentdatasources.value.map((combinedequipmentdatasource) =>
    String(combinedequipmentdatasource.id)
  );
  return datasources.value.filter((datasource) => !boundIds.includes(String(datasource.id)));
});

function loadCombinedEquipments() {
  const selectedId = currentCombinedEquipment.value ? currentCombinedEquipment.value.id : null;
  listCombinedEquipments()
    .then((response) => {
      combinedequipments.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        // keep the current selection; refresh its bound data source list
        const updated = combinedequipments.value.find(
          (combinedequipment) => combinedequipment.id === selectedId
        );
        if (updated) {
          currentCombinedEquipment.value = updated;
        }
        loadCombinedEquipmentDataSources(selectedId);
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

function loadCombinedEquipmentDataSources(combinedEquipmentId) {
  listCombinedEquipmentDataSources(combinedEquipmentId)
    .then((response) => {
      combinedequipmentdatasources.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onCombinedEquipmentChange(combinedEquipment) {
  currentCombinedEquipment.value = combinedEquipment;
  if (combinedEquipment && combinedEquipment.id) {
    loadCombinedEquipmentDataSources(combinedEquipment.id);
  } else {
    combinedequipmentdatasources.value = [];
  }
}

function onPair(dataSourceId) {
  const combinedEquipment = currentCombinedEquipment.value;
  if (!enabled.value || !combinedEquipment) {
    return;
  }
  bindCombinedEquipmentDataSource(combinedEquipment.id, dataSourceId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_DATASOURCE_SUCCESS'),
        showCloseButton: true
      });
      loadCombinedEquipmentDataSources(combinedEquipment.id);
      emit('datasource-changed');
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
  const combinedEquipment = currentCombinedEquipment.value;
  if (!enabled.value || !combinedEquipment) {
    return;
  }
  unbindCombinedEquipmentDataSource(combinedEquipment.id, dataSourceId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_DATASOURCE_SUCCESS'),
        showCloseButton: true
      });
      loadCombinedEquipmentDataSources(combinedEquipment.id);
      emit('datasource-changed');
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
    body: t('SETTING.PLEASE_SELECT_COMBINED_EQUIPMENT_FIRST'),
    showCloseButton: true
  });
}

// legacy combinedequipment.tabSelected: re-read the bound list
watch(
  () => props.active,
  (active, previous) => {
    if (active && !previous && currentCombinedEquipment.value && currentCombinedEquipment.value.id) {
      loadCombinedEquipmentDataSources(currentCombinedEquipment.value.id);
    }
  }
);

// legacy handleBroadcastCombinedEquipmentChanged
watch(
  () => props.version,
  () => {
    loadCombinedEquipments();
  }
);

onMounted(() => {
  loadDataSources();
  loadCombinedEquipments();
});
</script>
