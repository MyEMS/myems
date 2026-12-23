<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_TARIFF_DESCRIPTION')"
      :more-text="t('SETTING.BIND_TARIFF_DESCRIPTION_MORE')"
    />
    <DragBindPanel
      :cost-centers="costCenters"
      :current-cost-center="currentCostCenter"
      radio-name="radiocostcenter"
      input-prefix="radiocostcenter"
      :bound-title="boundTitle"
      :source-title="t('SETTING.TARIFF_LIST')"
      :bound="bound"
      :source="source"
      @update:current-cost-center="$emit('update:currentCostCenter', $event)"
      @pair="onPair"
      @unbind="onUnbind"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import DragBindPanel from '@/components/DragBindPanel.vue';
import { useToaster } from '@/composables/useToaster';
import { useSettingsStore } from '@/stores/settings';
import {
  listCostCenterTariffs,
  bindCostCenterTariff,
  unbindCostCenterTariff
} from '@/api/costcenter';
import { notifyLoadError } from '@/utils/listLoad';

// Bind tariff tab, a port of costcenter.html (second uib-tab) +
// CostCenterTariffController. The bound rows come from
// GET /costcenters/{id}/tariffs; the source list is the shared tariff list
// from the settings store minus the bound ids (legacy getAllTariffs filter).
// currentCostCenter is shared with the sibling binding tab through the view.

const props = defineProps({
  costCenters: { type: Array, default: () => [] },
  currentCostCenter: { type: Object, default: null }
});

defineEmits(['update:currentCostCenter']);

const { t } = useI18n();
const toaster = useToaster();
const settings = useSettingsStore();

const bound = ref([]);
let boundRequestSeq = 0;

const boundTitle = computed(() =>
  props.currentCostCenter ? props.currentCostCenter.name + t('SETTING.N_S_TARIFF') : ''
);

const source = computed(() => {
  const boundIds = bound.value.map((item) => item.id);
  return settings.tariffs.filter((tariff) => !boundIds.includes(tariff.id));
});

async function loadBound(costCenterId) {
  const requestSeq = ++boundRequestSeq;
  try {
    const response = await listCostCenterTariffs(costCenterId);
    if (
      requestSeq !== boundRequestSeq ||
      !props.currentCostCenter ||
      String(props.currentCostCenter.id) !== String(costCenterId)
    ) {
      return;
    }
    bound.value = response.status === 200 ? response.data : [];
  } catch (err) {
    if (
      requestSeq !== boundRequestSeq ||
      !props.currentCostCenter ||
      String(props.currentCostCenter.id) !== String(costCenterId)
    ) {
      return;
    }
    notifyLoadError(err);
  }
  // legacy getTariffsByCostCenterID always refreshes the full source list
  settings.loadTariffs();
}

watch(
  () => props.currentCostCenter,
  (costCenter) => {
    if (costCenter && costCenter.id) {
      loadBound(costCenter.id);
    } else {
      bound.value = [];
    }
  },
  { immediate: true }
);

function onPair(tariffId) {
  const costCenter = props.currentCostCenter;
  if (!costCenter) {
    return;
  }
  bindCostCenterTariff(costCenter.id, tariffId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template: t('TOASTER.BIND_TARIFF_SUCCESS') }),
        showCloseButton: true
      });
      loadBound(costCenter.id);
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

function onUnbind(tariffId) {
  const costCenter = props.currentCostCenter;
  if (!costCenter) {
    return;
  }
  unbindCostCenterTariff(costCenter.id, tariffId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template: t('TOASTER.UNBIND_TARIFF_SUCCESS') }),
        showCloseButton: true
      });
      loadBound(costCenter.id);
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

onMounted(() => {
  // legacy controller loads the full list on init (before any cost center)
  settings.loadTariffs();
});
</script>
