<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_DATA_SOURCE_DESCRIPTION')"
      :more-text="t('SETTING.BIND_DATA_SOURCE_DESCRIPTION_MORE')"
    />
    <MeterBindPanel
      :meter-options="equipments"
      :selected-meter="currentEquipment"
      :entity-title="t('COMMON.EQUIPMENT')"
      :select-label="t('EQUIPMENT.SELECT_EQUIPMENT')"
      :enabled="enabled"
      :bound-title="boundTitle"
      :source-title="t('SETTING.DATA_SOURCE_LIST')"
      source-panel-class="info"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="filteredDataSources"
      @meter-change="onEquipmentChange"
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
  listEquipments,
  listEquipmentDataSources,
  bindEquipmentDataSource,
  unbindEquipmentDataSource
} from '@/api/equipment';
import { listDataSources } from '@/api/datasource';

// Bind data source tab, a port of equipment.html (third uib-tab) +
// EquipmentDataSourceController. The middle panel lists the data sources
// bound to the selected equipment (GET /equipments/{id}/datasources) and
// doubles as the bind drop target; the right column lists every data source
// minus the bound ids. The legacy controller also sent the API-KEY header on
// these calls, but the Vue http client authenticates with User-UUID/Token
// only (the API key is not part of the session model), so it is omitted.
// Drag/drop is blocked until an equipment is selected, with the legacy
// DragDropWarningService toast (warning, body only).
// active=false -> true re-reads the bound list, matching the legacy
// equipment.tabSelected handler.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();

const equipments = ref([]);
const datasources = ref([]);
const equipmentdatasources = ref([]);
const currentEquipment = ref(null);

const enabled = computed(() => Boolean(currentEquipment.value && currentEquipment.value.id));

const boundTitle = computed(
  () => (currentEquipment.value ? currentEquipment.value.name : '') + t('SETTING.N_S_DATA_SOURCE')
);

const bound = computed(() =>
  equipmentdatasources.value.map((equipmentdatasource) => ({
    id: equipmentdatasource.id,
    name: equipmentdatasource.name,
    title: t('COMMON.EQUIPMENT') + ':' + equipmentdatasource.name
  }))
);

// legacy filterAvailableDataSources: exclude the bound ids from the source list
const filteredDataSources = computed(() => {
  const boundIds = equipmentdatasources.value.map((equipmentdatasource) =>
    String(equipmentdatasource.id)
  );
  return datasources.value.filter((datasource) => !boundIds.includes(String(datasource.id)));
});

function loadEquipments() {
  const selectedId = currentEquipment.value ? currentEquipment.value.id : null;
  listEquipments()
    .then((response) => {
      equipments.value = response.status === 200 ? response.data : [];
      if (selectedId != null) {
        // keep the current selection; refresh its bound data source list
        const updated = equipments.value.find((equipment) => equipment.id === selectedId);
        if (updated) {
          currentEquipment.value = updated;
        }
        loadEquipmentDataSources(selectedId);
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

function loadEquipmentDataSources(equipmentId) {
  listEquipmentDataSources(equipmentId)
    .then((response) => {
      equipmentdatasources.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onEquipmentChange(equipment) {
  currentEquipment.value = equipment;
  if (equipment && equipment.id) {
    loadEquipmentDataSources(equipment.id);
  } else {
    equipmentdatasources.value = [];
  }
}

function onPair(dataSourceId) {
  const equipment = currentEquipment.value;
  if (!enabled.value || !equipment) {
    return;
  }
  bindEquipmentDataSource(equipment.id, dataSourceId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.BIND_DATASOURCE_SUCCESS'),
        showCloseButton: true
      });
      loadEquipmentDataSources(equipment.id);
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
  const equipment = currentEquipment.value;
  if (!enabled.value || !equipment) {
    return;
  }
  unbindEquipmentDataSource(equipment.id, dataSourceId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.UNBIND_DATASOURCE_SUCCESS'),
        showCloseButton: true
      });
      loadEquipmentDataSources(equipment.id);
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
    body: t('SETTING.PLEASE_SELECT_EQUIPMENT_FIRST'),
    showCloseButton: true
  });
}

// legacy equipment.tabSelected: re-read the bound list
watch(
  () => props.active,
  (active, previous) => {
    if (active && !previous && currentEquipment.value && currentEquipment.value.id) {
      loadEquipmentDataSources(currentEquipment.value.id);
    }
  }
);

// legacy handleBroadcastEquipmentChanged
watch(
  () => props.version,
  () => {
    loadEquipments();
  }
);

onMounted(() => {
  loadDataSources();
  loadEquipments();
});
</script>
