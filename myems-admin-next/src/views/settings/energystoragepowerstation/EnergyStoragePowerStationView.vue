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
            <!-- uib-tab renders a panel only after its first activation and
                 keeps it mounted afterwards; the visited map reproduces that so
                 the bind tabs do not fetch stations / containers / users before
                 they are opened. -->
            <div
              v-for="tab in visibleTabs"
              v-show="activeTab === tab.key"
              :key="tab.key"
              class="tab-pane"
              :class="{ active: activeTab === tab.key }"
            >
              <component
                :is="tab.component"
                v-bind="tabProps(tab)"
                @changed="onStationChanged"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, markRaw, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import EnergyStoragePowerStationTab from './tabs/EnergyStoragePowerStationTab.vue';
import BindContainerTab from './tabs/BindContainerTab.vue';
import BindUserTab from './tabs/BindUserTab.vue';

// "Energy Storage Power Station" page (menu item
// /settings/energystoragepowerstation), a port of
// views/settings/energystoragepowerstation/energystoragepowerstation.html +
// EnergyStoragePowerStationMasterController. Three tabs in legacy order: the
// station list, bind energy storage container and bind user.
// EnergyStoragePowerStationTab emits "changed" after every CRUD; the legacy
// master forwarded handleEmitEnergyStoragePowerStationChanged as
// handleBroadcastEnergyStoragePowerStationChanged so both bind tabs re-read
// their station selector. stationVersion carries that signal.

const { t } = useI18n();

const tabs = [
  { key: 'energystoragepowerstation', labelKey: 'COMMON.ENERGY_STORAGE_POWER_STATION', component: markRaw(EnergyStoragePowerStationTab), main: true },
  { key: 'bindcontainer', labelKey: 'SETTING.BIND_ENERGY_STORAGE_CONTAINER', component: markRaw(BindContainerTab) },
  { key: 'binduser', labelKey: 'ENERGY_STORAGE_POWER_STATION.BIND_USER', component: markRaw(BindUserTab) }
];

const activeTab = ref('energystoragepowerstation');
const visited = reactive(
  tabs.reduce((map, tab) => {
    map[tab.key] = tab.main === true;
    return map;
  }, {})
);
const stationVersion = ref(0);

// only render the panes uib-tab would have built already
const visibleTabs = computed(() => tabs.filter((tab) => visited[tab.key]));

// the main list tab takes no active/version props (they would leak onto its
// root element as attributes)
function tabProps(tab) {
  if (tab.main) {
    return tab.props || {};
  }
  return {
    ...(tab.props || {}),
    active: activeTab.value === tab.key,
    version: stationVersion.value
  };
}

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

// legacy handleBroadcastEnergyStoragePowerStationChanged
function onStationChanged() {
  stationVersion.value += 1;
}
</script>
