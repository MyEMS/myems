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
                 the bind tab does not fetch microgrids / plants before it is
                 opened. -->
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
                @changed="onVirtualPowerPlantChanged"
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
import VirtualPowerPlantTab from './tabs/VirtualPowerPlantTab.vue';
import BindMicrogridTab from './tabs/BindMicrogridTab.vue';

// "Virtual Power Plant" page (menu item /settings/virtualpowerplant), a port of
// views/settings/virtualpowerplant/virtualpowerplant.html +
// VirtualPowerPlantMasterController. Two tabs in legacy order: the virtual
// power plant list and bind microgrid. VirtualPowerPlantTab emits "changed"
// after every CRUD; the legacy master forwarded handleEmitVirtualPowerPlantChanged
// as handleBroadcastVirtualPowerPlantChanged so the bind tab re-reads its plant
// selector. virtualPowerPlantVersion carries that signal.

const { t } = useI18n();

const tabs = [
  { key: 'virtualpowerplant', labelKey: 'COMMON.VIRTUAL_POWER_PLANT', component: markRaw(VirtualPowerPlantTab), main: true },
  { key: 'bindmicrogrid', labelKey: 'SETTING.BIND_MICROGRID', component: markRaw(BindMicrogridTab) }
];

const activeTab = ref('virtualpowerplant');
const visited = reactive(
  tabs.reduce((map, tab) => {
    map[tab.key] = tab.main === true;
    return map;
  }, {})
);
const virtualPowerPlantVersion = ref(0);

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
    version: virtualPowerPlantVersion.value
  };
}

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

// legacy handleBroadcastVirtualPowerPlantChanged
function onVirtualPowerPlantChanged() {
  virtualPowerPlantVersion.value += 1;
}
</script>
