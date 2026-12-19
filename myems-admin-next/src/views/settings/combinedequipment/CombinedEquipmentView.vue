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
                 visited map reproduces that so the five binding tabs do not
                 fetch combined equipments / equipments / meters / data
                 sources / commands before they are opened. -->
            <div
              v-if="visited.combinedequipment"
              v-show="activeTab === 'combinedequipment'"
              class="tab-pane"
              :class="{ active: activeTab === 'combinedequipment' }"
            >
              <CombinedEquipmentTab @changed="onCombinedEquipmentChanged" />
            </div>
            <div
              v-if="visited.bindequipment"
              v-show="activeTab === 'bindequipment'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindequipment' }"
            >
              <BindEquipmentTab
                :active="activeTab === 'bindequipment'"
                :version="combinedEquipmentVersion"
              />
            </div>
            <div
              v-if="visited.bindmeter"
              v-show="activeTab === 'bindmeter'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindmeter' }"
            >
              <BindMeterTab
                :active="activeTab === 'bindmeter'"
                :version="combinedEquipmentVersion"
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
                :version="combinedEquipmentVersion"
                @datasource-changed="onDataSourceChanged"
              />
            </div>
            <div
              v-if="visited.bindparameter"
              v-show="activeTab === 'bindparameter'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindparameter' }"
            >
              <BindParameterTab
                :version="combinedEquipmentVersion"
                :datasource-version="datasourceVersion"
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
                :version="combinedEquipmentVersion"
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
import CombinedEquipmentTab from './tabs/CombinedEquipmentTab.vue';
import BindEquipmentTab from './tabs/BindEquipmentTab.vue';
import BindMeterTab from './tabs/BindMeterTab.vue';
import BindDataSourceTab from './tabs/BindDataSourceTab.vue';
import BindParameterTab from './tabs/BindParameterTab.vue';
import BindCommandTab from './tabs/BindCommandTab.vue';

// "Combined Equipment" page (menu item /settings/combinedequipment), a port
// of views/settings/combinedequipment/combinedequipment.html +
// CombinedEquipmentMasterController.
// Six tabs: combined equipments / bind equipments / bind meters / bind data
// sources / bind parameters / bind commands.
// CombinedEquipmentTab broadcasts handleEmitCombinedEquipmentChanged after
// every CRUD; the legacy master forwarded it as
// handleBroadcastCombinedEquipmentChanged so the five binding tabs reload
// their combined equipment lists (keeping the current selection) and the
// bound rows. combinedEquipmentVersion carries that signal.
// The bind data source tab broadcasts
// handleBroadcastCombinedEquipmentDataSourceChanged after every bind/unbind;
// the bind parameter tab re-reads its datasource points when the id matches
// the currently selected combined equipment. datasourceVersion carries that
// signal (the payload id always matches here because only one view exists).

const { t } = useI18n();

const tabs = [
  { key: 'combinedequipment', labelKey: 'COMMON.COMBINED_EQUIPMENT' },
  { key: 'bindequipment', labelKey: 'COMBINED_EQUIPMENT.BIND_EQUIPMENT' },
  { key: 'bindmeter', labelKey: 'SETTING.BIND_METER' },
  { key: 'binddatasource', labelKey: 'SETTING.BIND_DATA_SOURCE' },
  { key: 'bindparameter', labelKey: 'COMBINED_EQUIPMENT.BIND_PARAMETER' },
  { key: 'bindcommand', labelKey: 'SETTING.BIND_COMMAND' }
];

const activeTab = ref('combinedequipment');
const visited = reactive({
  combinedequipment: true,
  bindequipment: false,
  bindmeter: false,
  binddatasource: false,
  bindparameter: false,
  bindcommand: false
});
const combinedEquipmentVersion = ref(0);
const datasourceVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onCombinedEquipmentChanged() {
  combinedEquipmentVersion.value += 1;
}

function onDataSourceChanged() {
  datasourceVersion.value += 1;
}
</script>
