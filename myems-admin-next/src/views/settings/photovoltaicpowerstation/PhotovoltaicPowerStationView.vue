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
                 the bind / sub-device tabs do not fetch stations, data sources
                 or points before they are opened. -->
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
import PhotovoltaicPowerStationTab from './tabs/PhotovoltaicPowerStationTab.vue';
import BindDataSourceTab from './tabs/BindDataSourceTab.vue';
import PVPSSubDeviceTab from './tabs/PVPSSubDeviceTab.vue';
import BindUserTab from './tabs/BindUserTab.vue';
import { subDeviceTypes } from './subdevices';

// "Photovoltaic Power Station" page (menu item
// /settings/photovoltaicpowerstation), a port of
// views/settings/photovoltaicpowerstation/photovoltaicpowerstation.html +
// PhotovoltaicPowerStationMasterController. Six tabs in legacy order: the
// station list, bind data source, invertor, grid, load and bind user.
// PhotovoltaicPowerStationTab emits "changed" after every CRUD; the legacy
// master forwarded handleEmitPhotovoltaicPowerStationChanged as
// handleBroadcastPhotovoltaicPowerStationChanged so all other tabs re-read
// their station selectors. stationVersion carries that signal.

const { t } = useI18n();

const tabs = [
  { key: 'photovoltaicpowerstation', labelKey: 'COMMON.PHOTOVOLTAIC_POWER_STATION', component: markRaw(PhotovoltaicPowerStationTab), main: true },
  { key: 'binddatasource', labelKey: 'SETTING.BIND_DATA_SOURCE', component: markRaw(BindDataSourceTab) },
  { key: 'invertor', labelKey: 'PHOTOVOLTAIC_POWER_STATION.INVERTOR', component: markRaw(PVPSSubDeviceTab), props: { config: subDeviceTypes.invertor } },
  { key: 'grid', labelKey: 'PHOTOVOLTAIC_POWER_STATION.GRID', component: markRaw(PVPSSubDeviceTab), props: { config: subDeviceTypes.grid } },
  { key: 'load', labelKey: 'PHOTOVOLTAIC_POWER_STATION.LOAD', component: markRaw(PVPSSubDeviceTab), props: { config: subDeviceTypes.load } },
  { key: 'binduser', labelKey: 'PHOTOVOLTAIC_POWER_STATION.BIND_USER', component: markRaw(BindUserTab) }
];

const activeTab = ref('photovoltaicpowerstation');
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

// legacy handleBroadcastPhotovoltaicPowerStationChanged
function onStationChanged() {
  stationVersion.value += 1;
}
</script>
