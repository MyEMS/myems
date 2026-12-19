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
                 keeps it mounted afterwards; the visited map reproduces that
                 so the eleven secondary tabs do not fetch microgrids /
                 datasources / sensors / users before they are opened. -->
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
                @changed="onMicrogridChanged"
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
import MicrogridTab from './tabs/MicrogridTab.vue';
import SubDeviceTab from './tabs/SubDeviceTab.vue';
import BindDataSourceTab from './tabs/BindDataSourceTab.vue';
import BindSensorTab from './tabs/BindSensorTab.vue';
import BindUserTab from './tabs/BindUserTab.vue';
import { subDeviceTypes } from './subdevices';

// "Microgrid" page (menu item /settings/microgrid), a port of
// views/settings/microgrid/microgrid.html + MicrogridMasterController.
// Twelve tabs in legacy order: microgrid list, bind data source, the eight
// sub-device tabs (PCS, PV, battery, EV charger, grid, load, heat pump,
// generator - note that bind sensor sits between heat pump and generator),
// bind sensor and bind user.
// MicrogridTab emits "changed" after every CRUD; the legacy master forwarded
// handleEmitMicrogridChanged as handleBroadcastMicrogridChanged so all other
// tabs re-read their microgrid selectors. microgridVersion carries that
// signal. The eight sub-device tabs share SubDeviceTab driven by the configs
// in subdevices.js.

const { t } = useI18n();

const tabs = [
  { key: 'microgrid', labelKey: 'COMMON.MICROGRID', component: markRaw(MicrogridTab), main: true },
  { key: 'binddatasource', labelKey: 'SETTING.BIND_DATA_SOURCE', component: markRaw(BindDataSourceTab) },
  { key: 'pcs', labelKey: 'MICROGRID.MICROGRID_POWER_CONVERSION_SYSTEM', component: markRaw(SubDeviceTab), props: { config: subDeviceTypes.powerconversionsystem } },
  { key: 'photovoltaic', labelKey: 'MICROGRID.MICROGRID_PHOTOVOLTAIC', component: markRaw(SubDeviceTab), props: { config: subDeviceTypes.photovoltaic } },
  { key: 'battery', labelKey: 'MICROGRID.MICROGRID_BATTERY', component: markRaw(SubDeviceTab), props: { config: subDeviceTypes.battery } },
  { key: 'evcharger', labelKey: 'MICROGRID.MICROGRID_EVCHARGER', component: markRaw(SubDeviceTab), props: { config: subDeviceTypes.evcharger } },
  { key: 'grid', labelKey: 'MICROGRID.MICROGRID_GRID', component: markRaw(SubDeviceTab), props: { config: subDeviceTypes.grid } },
  { key: 'load', labelKey: 'MICROGRID.MICROGRID_LOAD', component: markRaw(SubDeviceTab), props: { config: subDeviceTypes.load } },
  { key: 'heatpump', labelKey: 'MICROGRID.MICROGRID_HEATPUMP', component: markRaw(SubDeviceTab), props: { config: subDeviceTypes.heatpump } },
  { key: 'bindsensor', labelKey: 'SETTING.BIND_SENSOR', component: markRaw(BindSensorTab) },
  { key: 'generator', labelKey: 'MICROGRID.MICROGRID_GENERATOR', component: markRaw(SubDeviceTab), props: { config: subDeviceTypes.generator } },
  { key: 'binduser', labelKey: 'MICROGRID.BIND_USER', component: markRaw(BindUserTab) }
];

const activeTab = ref('microgrid');
const visited = reactive(
  tabs.reduce((map, tab) => {
    map[tab.key] = tab.main === true;
    return map;
  }, {})
);
const microgridVersion = ref(0);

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
    version: microgridVersion.value
  };
}

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

// legacy handleBroadcastMicrogridChanged
function onMicrogridChanged() {
  microgridVersion.value += 1;
}
</script>
