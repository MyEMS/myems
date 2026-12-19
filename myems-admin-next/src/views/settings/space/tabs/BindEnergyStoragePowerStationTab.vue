<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SPACE.BIND_ENERGY_STORAGE_POWER_STATION_DESCRIPTION')"
      :more-text="t('SPACE.BIND_ENERGY_STORAGE_POWER_STATION_DESCRIPTION_MORE')"
    />
    <SpaceBindPanel
      :spaces="spaces"
      :selected-space-id="selectedSpaceId"
      :enabled="isSpaceSelected"
      :bound-title="boundTitle"
      :source-title="t('COMMON.ENERGY_STORAGE_POWER_STATION')"
      bound-body-class="maxheight"
      source-panel-class="primary"
      source-button-class="info"
      source-height="765px"
      :bound="bound"
      :source="source"
      @space-select="onSpaceSelect"
      @pair="onPair"
      @unbind="onUnbind"
      @blocked="onBlocked"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import SpaceBindPanel from '@/components/SpaceBindPanel.vue';
import { useSpaceBindTab } from '@/composables/useSpaceBindTab';
import { listAllEnergyStoragePowerStations } from '@/api/space';

// BindEnergyStoragePowerStationTab - space binding tab for energystoragepowerstations.
// Uses the shared useSpaceBindTab composable for all logic.

const props = defineProps({ active: { type: Boolean, default: false }, version: { type: Number, default: 0 } });
const { t } = useI18n();

const {
  spaces,
  selectedSpaceId,
  isSpaceSelected,
  bound,
  source,
  onSpaceSelect,
  onPair,
  onUnbind,
  onBlocked
} = useSpaceBindTab(
  {
    entityType: 'energystoragepowerstations',
    fetchAllEntities: listAllEnergyStoragePowerStations,
    bindToastKey: 'TOASTER.BIND_ENERGY_STORAGE_POWER_STATION_SUCCESS',
    unbindToastKey: 'TOASTER.UNBIND_ENERGY_STORAGE_POWER_STATION_SUCCESS',
    blockedToastKey: 'SETTING.PLEASE_SELECT_SPACE_FIRST'
  },
  props
);

const boundTitle = computed(() => {
  const space = spaces.value.find((s) => s.id === selectedSpaceId.value);
  return (space ? space.name : '') + t('SPACE.N_S_ENERGY_STORAGE_POWER_STATION');
});
</script>
