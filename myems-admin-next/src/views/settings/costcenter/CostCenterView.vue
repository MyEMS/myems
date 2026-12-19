<template>
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="tabs-container">
          <ul class="nav nav-tabs">
            <li
              v-for="tab in tabs"
              :key="tab.key"
              :class="{ active: activeTab === tab.key }"
            >
              <a
                href="#"
                @click.prevent="activeTab = tab.key"
              >{{ t(tab.labelKey) }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <!-- v-show keeps all four tabs mounted, matching the legacy
                 uib-tabset (no re-initialisation when switching); the binding
                 tabs share currentCostCenter through this view. -->
            <div
              v-show="activeTab === 'costcenter'"
              class="tab-pane"
              :class="{ active: activeTab === 'costcenter' }"
            >
              <CostCenterTab @changed="onCostCenterChanged" />
            </div>
            <div
              v-show="activeTab === 'tariff'"
              class="tab-pane"
              :class="{ active: activeTab === 'tariff' }"
            >
              <BindTariffTab
                v-model:current-cost-center="currentCostCenter"
                :cost-centers="settings.costcenters"
              />
            </div>
            <div
              v-show="activeTab === 'emissionfactor'"
              class="tab-pane"
              :class="{ active: activeTab === 'emissionfactor' }"
            >
              <BindEmissionFactorTab
                v-model:current-cost-center="currentCostCenter"
                :cost-centers="settings.costcenters"
              />
            </div>
            <div
              v-show="activeTab === 'costfile'"
              class="tab-pane"
              :class="{ active: activeTab === 'costfile' }"
            >
              <CostFileTab />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useSettingsStore } from '@/stores/settings';
import CostCenterTab from './tabs/CostCenterTab.vue';
import BindTariffTab from './tabs/BindTariffTab.vue';
import BindEmissionFactorTab from './tabs/BindEmissionFactorTab.vue';
import CostFileTab from './tabs/CostFileTab.vue';

// "Cost Center" page (menu item /settings/costcenter), a port of
// views/settings/costcenter/costcenter.html + CostCenterMasterController.
// Four tabs: list CRUD / bind tariffs / bind emission factors / cost files.
// currentCostCenter lives here because the legacy binding tabs shared it via
// $parent.currentCostCenter; after any CRUD the selection resets to the first
// row and both binding tabs reload their bound lists (legacy broadcast).

const { t } = useI18n();
const settings = useSettingsStore();

const tabs = [
  { key: 'costcenter', labelKey: 'SETTING.COSTCENTER' },
  { key: 'tariff', labelKey: 'SETTING.BIND_TARIFF' },
  { key: 'emissionfactor', labelKey: 'SETTING.BIND_EMISSION_FACTOR' },
  { key: 'costfile', labelKey: 'SETTING.COST_FILE' }
];

const activeTab = ref('costcenter');
const currentCostCenter = ref(null);

// Legacy getAllCostCenters: select the first row when the list loads.
function resetCurrentCostCenter() {
  currentCostCenter.value = settings.costcenters.length > 0 ? settings.costcenters[0] : null;
}

// Legacy handleEmitCostCenterChanged: the binding tabs reload through their
// watchers because the selected row becomes a fresh object reference.
function onCostCenterChanged() {
  resetCurrentCostCenter();
}

onMounted(async () => {
  await settings.loadCostCenters();
  resetCurrentCostCenter();
});
</script>
