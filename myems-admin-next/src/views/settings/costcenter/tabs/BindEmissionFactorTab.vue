<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.BIND_EMISSION_FACTOR_DESCRIPTION')"
      :more-text="t('SETTING.BIND_EMISSION_FACTOR_DESCRIPTION_MORE')"
    />
    <DragBindPanel
      :cost-centers="costCenters"
      :current-cost-center="currentCostCenter"
      radio-name="radioemissionfactor"
      input-prefix="radioemissionfactor"
      :bound-title="boundTitle"
      :source-title="t('SETTING.EMISSION_FACTOR_LIST')"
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
  listCostCenterEmissionFactors,
  bindCostCenterEmissionFactor,
  unbindCostCenterEmissionFactor
} from '@/api/costcenter';
import { notifyLoadError } from '@/utils/listLoad';

// Bind emission factor tab, a port of costcenter.html (third uib-tab) +
// CostCenterEmissionFactorController. Same behaviour as BindTariffTab with
// GET/POST/DELETE /costcenters/{id}/emissionfactors.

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
  props.currentCostCenter
    ? props.currentCostCenter.name + t('SETTING.N_S_EMISSION_FACTOR')
    : ''
);

const source = computed(() => {
  const boundIds = bound.value.map((item) => item.id);
  return settings.emissionfactors.filter((emissionFactor) => !boundIds.includes(emissionFactor.id));
});

async function loadBound(costCenterId) {
  const requestSeq = ++boundRequestSeq;
  try {
    const response = await listCostCenterEmissionFactors(costCenterId);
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
  // legacy getEmissionFactorsByCostCenterID always refreshes the full source list
  settings.loadEmissionFactors();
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

function onPair(emissionFactorId) {
  const costCenter = props.currentCostCenter;
  if (!costCenter) {
    return;
  }
  bindCostCenterEmissionFactor(costCenter.id, emissionFactorId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', {
          template: t('TOASTER.BIND_EMISSION_FACTOR_SUCCESS')
        }),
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

function onUnbind(emissionFactorId) {
  const costCenter = props.currentCostCenter;
  if (!costCenter) {
    return;
  }
  unbindCostCenterEmissionFactor(costCenter.id, emissionFactorId)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', {
          template: t('TOASTER.UNBIND_EMISSION_FACTOR_SUCCESS')
        }),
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
  settings.loadEmissionFactors();
});
</script>
