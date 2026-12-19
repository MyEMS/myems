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
                 keeps it mounted afterwards (destroy-on-hide is off); the
                 visited map reproduces that so the four binding tabs do not
                 fetch equipments / meters / data sources / commands before
                 they are opened. -->
            <div
              v-if="visited.equipment"
              v-show="activeTab === 'equipment'"
              class="tab-pane"
              :class="{ active: activeTab === 'equipment' }"
            >
              <EquipmentTab @changed="onEquipmentChanged" />
            </div>
            <div
              v-if="visited.bindmeter"
              v-show="activeTab === 'bindmeter'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindmeter' }"
            >
              <BindMeterTab
                :active="activeTab === 'bindmeter'"
                :version="equipmentVersion"
              />
            </div>
            <div
              v-if="visited.binddatasource"
              v-show="activeTab === 'binddatasource'"
              class="tab-pane"
              :class="{ active: activeTab === 'binddatasource' }"
            >
              <BindDataSourceTab
                :active="activeTab === 'binddatasource'"
                :version="equipmentVersion"
              />
            </div>
            <div
              v-if="visited.bindparameter"
              v-show="activeTab === 'bindparameter'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindparameter' }"
            >
              <BindParameterTab :version="equipmentVersion" />
            </div>
            <div
              v-if="visited.bindcommand"
              v-show="activeTab === 'bindcommand'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindcommand' }"
            >
              <BindCommandTab
                :active="activeTab === 'bindcommand'"
                :version="equipmentVersion"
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
import EquipmentTab from './tabs/EquipmentTab.vue';
import BindMeterTab from './tabs/BindMeterTab.vue';
import BindDataSourceTab from './tabs/BindDataSourceTab.vue';
import BindParameterTab from './tabs/BindParameterTab.vue';
import BindCommandTab from './tabs/BindCommandTab.vue';

// "Equipment" page (menu item /settings/equipment), a port of
// views/settings/equipment/equipment.html + EquipmentMasterController.
// Five tabs: equipments / bind meters / bind data sources / bind parameters /
// bind commands.
// EquipmentTab broadcasts handleEmitEquipmentChanged after every CRUD; the
// legacy master forwarded it as handleBroadcastEquipmentChanged so the four
// binding tabs reload their equipment lists (keeping the current selection)
// and the bound rows. equipmentVersion carries that signal.

const { t } = useI18n();

const tabs = [
  { key: 'equipment', labelKey: 'COMMON.EQUIPMENT' },
  { key: 'bindmeter', labelKey: 'SETTING.BIND_METER' },
  { key: 'binddatasource', labelKey: 'SETTING.BIND_DATA_SOURCE' },
  { key: 'bindparameter', labelKey: 'EQUIPMENT.BIND_PARAMETER' },
  { key: 'bindcommand', labelKey: 'SETTING.BIND_COMMAND' }
];

const activeTab = ref('equipment');
const visited = reactive({
  equipment: true,
  bindmeter: false,
  binddatasource: false,
  bindparameter: false,
  bindcommand: false
});
const equipmentVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onEquipmentChanged() {
  equipmentVersion.value += 1;
}
</script>
