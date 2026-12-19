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
                @click.prevent="activate(tab.key)"
              >{{ t(tab.labelKey) }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div
              v-if="visited.system"
              v-show="activeTab === 'system'"
              class="tab-pane"
              :class="{ active: activeTab === 'system' }"
            >
              <DistributionSystemTab @changed="onSystemChanged" />
            </div>
            <div
              v-if="visited.circuit"
              v-show="activeTab === 'circuit'"
              class="tab-pane"
              :class="{ active: activeTab === 'circuit' }"
            >
              <CircuitTab
                :active="activeTab === 'circuit'"
                :version="systemVersion"
                @changed="onCircuitChanged"
              />
            </div>
            <div
              v-if="visited.bindpoint"
              v-show="activeTab === 'bindpoint'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindpoint' }"
            >
              <BindPointTab
                :active="activeTab === 'bindpoint'"
                :version="circuitVersion"
              />
            </div>
            <div
              v-if="visited.preview"
              v-show="activeTab === 'preview'"
              class="tab-pane"
              :class="{ active: activeTab === 'preview' }"
            >
              <PreviewTab
                :active="activeTab === 'preview'"
                :version="systemVersion"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DistributionSystemTab from './tabs/DistributionSystemTab.vue';
import CircuitTab from './tabs/CircuitTab.vue';
import BindPointTab from './tabs/BindPointTab.vue';
import PreviewTab from './tabs/PreviewTab.vue';

// "Distribution System" page (menu item /settings/distributionsystem), a port of
// views/settings/distributionsystem/distributionsystem.html +
// DistributionSystemMasterController.
// Four tabs: system list, distribution circuit, bind point, preview.
// The master controller relays two broadcasts:
//   handleEmitDistributionSystemChanged  -> circuit + preview reload their
//     system selects (systemVersion)
//   handleEmitDistributionCircuitChanged -> bind point reloads its circuit list
//     (circuitVersion)
// so the view keeps two independent version counters.

const { t } = useI18n();

const tabs = [
  { key: 'system', labelKey: 'COMMON.DISTRIBUTION_SYSTEM' },
  { key: 'circuit', labelKey: 'DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT' },
  { key: 'bindpoint', labelKey: 'SETTING.BIND_POINT' },
  { key: 'preview', labelKey: 'DISTRIBUTION_SYSTEM.PREVIEW' }
];

const activeTab = ref('system');
const visited = reactive({
  system: true,
  circuit: false,
  bindpoint: false,
  preview: false
});
const systemVersion = ref(0);
const circuitVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onSystemChanged() {
  systemVersion.value += 1;
}

function onCircuitChanged() {
  circuitVersion.value += 1;
}
</script>
