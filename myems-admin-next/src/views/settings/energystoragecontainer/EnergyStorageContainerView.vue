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
                 the twelve tabs do not fetch containers, data sources, meters or
                 points before they are opened. -->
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
                @changed="onContainerChanged"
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
import EnergyStorageContainerTab from './tabs/EnergyStorageContainerTab.vue';
import BindDataSourceTab from './tabs/BindDataSourceTab.vue';
import EnergyStorageContainerSubDeviceTab from './tabs/EnergyStorageContainerSubDeviceTab.vue';
import ScheduleTab from './tabs/ScheduleTab.vue';
import BindCommandTab from './tabs/BindCommandTab.vue';
import { subDeviceTypes } from './subdevices';

// "Energy Storage Container" page (menu item /settings/energystoragecontainer),
// a port of views/settings/energystoragecontainer/energystoragecontainer.html +
// EnergyStorageContainerMasterController. Twelve tabs in legacy order: the
// container list, bind data source, the eight sub-device tabs (power conversion
// system, battery, grid, load, hvac, firecontrol, dcdc, sts), schedule and bind
// command. EnergyStorageContainerTab emits "changed" after every CRUD; the
// legacy master forwarded handleEmitEnergyStorageContainerChanged as
// handleBroadcastEnergyStorageContainerChanged so all other tabs re-read their
// container selectors. containerVersion carries that signal.

const { t } = useI18n();

const tabs = [
  { key: 'energystoragecontainer', labelKey: 'COMMON.ENERGY_STORAGE_CONTAINER', component: markRaw(EnergyStorageContainerTab), main: true },
  { key: 'binddatasource', labelKey: 'SETTING.BIND_DATA_SOURCE', component: markRaw(BindDataSourceTab) },
  { key: 'powerconversionsystem', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_POWER_CONVERSION_SYSTEM', component: markRaw(EnergyStorageContainerSubDeviceTab), props: { config: subDeviceTypes.powerconversionsystem } },
  { key: 'battery', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_BATTERY', component: markRaw(EnergyStorageContainerSubDeviceTab), props: { config: subDeviceTypes.battery } },
  { key: 'grid', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_GRID', component: markRaw(EnergyStorageContainerSubDeviceTab), props: { config: subDeviceTypes.grid } },
  { key: 'load', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_LOAD', component: markRaw(EnergyStorageContainerSubDeviceTab), props: { config: subDeviceTypes.load } },
  { key: 'hvac', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_HVAC', component: markRaw(EnergyStorageContainerSubDeviceTab), props: { config: subDeviceTypes.hvac } },
  { key: 'firecontrol', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_FIRECONTROL', component: markRaw(EnergyStorageContainerSubDeviceTab), props: { config: subDeviceTypes.firecontrol } },
  { key: 'dcdc', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_DCDC', component: markRaw(EnergyStorageContainerSubDeviceTab), props: { config: subDeviceTypes.dcdc } },
  { key: 'sts', labelKey: 'ENERGY_STORAGE_CONTAINER.ENERGY_STORAGE_CONTAINER_STS', component: markRaw(EnergyStorageContainerSubDeviceTab), props: { config: subDeviceTypes.sts } },
  { key: 'schedule', labelKey: 'SETTING.SCHEDULE', component: markRaw(ScheduleTab) },
  { key: 'bindcommand', labelKey: 'SETTING.BIND_COMMAND', component: markRaw(BindCommandTab) }
];

const activeTab = ref('energystoragecontainer');
const visited = reactive(
  tabs.reduce((map, tab) => {
    map[tab.key] = tab.main === true;
    return map;
  }, {})
);
const containerVersion = ref(0);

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
    version: containerVersion.value
  };
}

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

// legacy handleBroadcastEnergyStorageContainerChanged
function onContainerChanged() {
  containerVersion.value += 1;
}
</script>
