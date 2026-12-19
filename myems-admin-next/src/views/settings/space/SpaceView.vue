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
            <!-- Lazy rendering: v-if mounts the tab after first visit; v-show
                 keeps it alive once mounted. Matches M10/M11 pattern. -->
            <div
              v-if="visited.space"
              v-show="activeTab === 'space'"
              class="tab-pane"
              :class="{ active: activeTab === 'space' }"
            >
              <SpaceTab @changed="onSpaceChanged" />
            </div>
            <div
              v-if="visited.bindmeter"
              v-show="activeTab === 'bindmeter'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindmeter' }"
            >
              <BindMeterTab
                :active="activeTab === 'bindmeter'"
                :version="spaceVersion"
              />
            </div>
            <div
              v-if="visited.bindequipment"
              v-show="activeTab === 'bindequipment'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindequipment' }"
            >
              <BindEquipmentTab
                :active="activeTab === 'bindequipment'"
                :version="spaceVersion"
              />
            </div>
            <div
              v-if="visited.bindcombinedequipment"
              v-show="activeTab === 'bindcombinedequipment'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindcombinedequipment' }"
            >
              <BindCombinedEquipmentTab
                :active="activeTab === 'bindcombinedequipment'"
                :version="spaceVersion"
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
                :version="spaceVersion"
              />
            </div>
            <div
              v-if="visited.bindsensor"
              v-show="activeTab === 'bindsensor'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindsensor' }"
            >
              <BindSensorTab
                :active="activeTab === 'bindsensor'"
                :version="spaceVersion"
              />
            </div>
            <div
              v-if="visited.bindtenant"
              v-show="activeTab === 'bindtenant'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindtenant' }"
            >
              <BindTenantTab
                :active="activeTab === 'bindtenant'"
                :version="spaceVersion"
              />
            </div>
            <div
              v-if="visited.bindstore"
              v-show="activeTab === 'bindstore'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindstore' }"
            >
              <BindStoreTab
                :active="activeTab === 'bindstore'"
                :version="spaceVersion"
              />
            </div>
            <div
              v-if="visited.bindshopfloor"
              v-show="activeTab === 'bindshopfloor'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindshopfloor' }"
            >
              <BindShopfloorTab
                :active="activeTab === 'bindshopfloor'"
                :version="spaceVersion"
              />
            </div>
            <div
              v-if="visited.bindenergyflowdiagram"
              v-show="activeTab === 'bindenergyflowdiagram'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindenergyflowdiagram' }"
            >
              <BindEnergyFlowDiagramTab
                :active="activeTab === 'bindenergyflowdiagram'"
                :version="spaceVersion"
              />
            </div>
            <div
              v-if="visited.binddistributionsystem"
              v-show="activeTab === 'binddistributionsystem'"
              class="tab-pane"
              :class="{ active: activeTab === 'binddistributionsystem' }"
            >
              <BindDistributionSystemTab
                :active="activeTab === 'binddistributionsystem'"
                :version="spaceVersion"
              />
            </div>
            <div
              v-if="visited.bindworkingcalendar"
              v-show="activeTab === 'bindworkingcalendar'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindworkingcalendar' }"
            >
              <BindWorkingCalendarTab
                :active="activeTab === 'bindworkingcalendar'"
                :version="spaceVersion"
              />
            </div>
            <div
              v-if="visited.bindcommand"
              v-show="activeTab === 'bindcommand'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindcommand' }"
            >
              <BindCommandTab
                :active="activeTab === 'bindcommand'"
                :version="spaceVersion"
              />
            </div>
            <div
              v-if="visited.bindenergystoragepowerstation"
              v-show="activeTab === 'bindenergystoragepowerstation'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindenergystoragepowerstation' }"
            >
              <BindEnergyStoragePowerStationTab
                :active="activeTab === 'bindenergystoragepowerstation'"
                :version="spaceVersion"
              />
            </div>
            <div
              v-if="visited.bindphotovoltaicpowerstation"
              v-show="activeTab === 'bindphotovoltaicpowerstation'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindphotovoltaicpowerstation' }"
            >
              <BindPhotovoltaicPowerStationTab
                :active="activeTab === 'bindphotovoltaicpowerstation'"
                :version="spaceVersion"
              />
            </div>
            <div
              v-if="visited.bindmicrogrid"
              v-show="activeTab === 'bindmicrogrid'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindmicrogrid' }"
            >
              <BindMicrogridTab
                :active="activeTab === 'bindmicrogrid'"
                :version="spaceVersion"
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
import SpaceTab from './tabs/SpaceTab.vue';
import BindMeterTab from './tabs/BindMeterTab.vue';
import BindEquipmentTab from './tabs/BindEquipmentTab.vue';
import BindCombinedEquipmentTab from './tabs/BindCombinedEquipmentTab.vue';
import BindPointTab from './tabs/BindPointTab.vue';
import BindSensorTab from './tabs/BindSensorTab.vue';
import BindTenantTab from './tabs/BindTenantTab.vue';
import BindStoreTab from './tabs/BindStoreTab.vue';
import BindShopfloorTab from './tabs/BindShopfloorTab.vue';
import BindEnergyFlowDiagramTab from './tabs/BindEnergyFlowDiagramTab.vue';
import BindDistributionSystemTab from './tabs/BindDistributionSystemTab.vue';
import BindWorkingCalendarTab from './tabs/BindWorkingCalendarTab.vue';
import BindCommandTab from './tabs/BindCommandTab.vue';
import BindEnergyStoragePowerStationTab from './tabs/BindEnergyStoragePowerStationTab.vue';
import BindPhotovoltaicPowerStationTab from './tabs/BindPhotovoltaicPowerStationTab.vue';
import BindMicrogridTab from './tabs/BindMicrogridTab.vue';

// "Space" page (menu item /settings/space), a port of
// views/settings/space/space.html + SpaceMasterController.
// 16 tabs: space CRUD + 15 binding tabs (meter, equipment, combined equipment,
// point, sensor, tenant, store, shopfloor, energy flow diagram, distribution
// system, working calendar, command, energy storage power station,
// photovoltaic power station, microgrid).
// SpaceTab emits "changed" after every CRUD -> spaceVersion increments ->
// binding tabs reload their spaces list (keeping current selection).

const { t } = useI18n();

const tabs = [
  { key: 'space', labelKey: 'COMMON.SPACE' },
  { key: 'bindmeter', labelKey: 'SETTING.BIND_METER' },
  { key: 'bindequipment', labelKey: 'SPACE.BIND_EQUIPMENT' },
  { key: 'bindcombinedequipment', labelKey: 'SPACE.BIND_COMBINED_EQUIPMENT' },
  { key: 'bindpoint', labelKey: 'SETTING.BIND_POINT' },
  { key: 'bindsensor', labelKey: 'SETTING.BIND_SENSOR' },
  { key: 'bindtenant', labelKey: 'SPACE.BIND_TENANT' },
  { key: 'bindstore', labelKey: 'SPACE.BIND_STORE' },
  { key: 'bindshopfloor', labelKey: 'SPACE.BIND_SHOPFLOOR' },
  { key: 'bindenergyflowdiagram', labelKey: 'SPACE.BIND_ENERGY_FLOW_DIAGRAM' },
  { key: 'binddistributionsystem', labelKey: 'SPACE.BIND_DISTRIBUTION_SYSTEM' },
  { key: 'bindworkingcalendar', labelKey: 'WORKING_CALENDAR.BIND_WORKING_CALENDAR' },
  { key: 'bindcommand', labelKey: 'SETTING.BIND_COMMAND' },
  { key: 'bindenergystoragepowerstation', labelKey: 'SPACE.BIND_ENERGY_STORAGE_POWER_STATION' },
  { key: 'bindphotovoltaicpowerstation', labelKey: 'SPACE.BIND_PHOTOVOLTAIC_POWER_STATION' },
  { key: 'bindmicrogrid', labelKey: 'SPACE.BIND_MICROGRID' }
];

const activeTab = ref('space');
const visited = reactive({
  space: true,
  bindmeter: false,
  bindequipment: false,
  bindcombinedequipment: false,
  bindpoint: false,
  bindsensor: false,
  bindtenant: false,
  bindstore: false,
  bindshopfloor: false,
  bindenergyflowdiagram: false,
  binddistributionsystem: false,
  bindworkingcalendar: false,
  bindcommand: false,
  bindenergystoragepowerstation: false,
  bindphotovoltaicpowerstation: false,
  bindmicrogrid: false
});
const spaceVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onSpaceChanged() {
  spaceVersion.value += 1;
}
</script>
