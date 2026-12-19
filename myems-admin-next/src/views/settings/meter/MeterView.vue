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
                 visited map reproduces that, so the tree, the dialogs and the
                 8s offline-meter-file polling do not start before their tab
                 is opened. -->
            <div
              v-if="visited.meter"
              v-show="activeTab === 'meter'"
              class="tab-pane"
              :class="{ active: activeTab === 'meter' }"
            >
              <MeterTab @changed="onMeterChanged" />
            </div>
            <div
              v-if="visited.bindpoint"
              v-show="activeTab === 'bindpoint'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindpoint' }"
            >
              <BindPointTab
                :active="activeTab === 'bindpoint'"
                :version="meterVersion"
              />
            </div>
            <div
              v-if="visited.treeview"
              v-show="activeTab === 'treeview'"
              class="tab-pane"
              :class="{ active: activeTab === 'treeview' }"
            >
              <TreeViewTab :version="meterVersion" />
            </div>
            <div
              v-if="visited.virtualmeter"
              v-show="activeTab === 'virtualmeter'"
              class="tab-pane"
              :class="{ active: activeTab === 'virtualmeter' }"
            >
              <VirtualMeterTab
                :meter-version="meterVersion"
                :offline-meter-version="offlineMeterVersion"
              />
            </div>
            <div
              v-if="visited.offlinemeter"
              v-show="activeTab === 'offlinemeter'"
              class="tab-pane"
              :class="{ active: activeTab === 'offlinemeter' }"
            >
              <OfflineMeterTab @changed="onOfflineMeterChanged" />
            </div>
            <div
              v-if="visited.offlinemeterfile"
              v-show="activeTab === 'offlinemeterfile'"
              class="tab-pane"
              :class="{ active: activeTab === 'offlinemeterfile' }"
            >
              <OfflineMeterFileTab />
            </div>
            <div
              v-if="visited.bindcommand"
              v-show="activeTab === 'bindcommand'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindcommand' }"
            >
              <BindCommandTab
                :active="activeTab === 'bindcommand'"
                :version="meterVersion"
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
import MeterTab from './tabs/MeterTab.vue';
import BindPointTab from './tabs/BindPointTab.vue';
import TreeViewTab from './tabs/TreeViewTab.vue';
import VirtualMeterTab from './tabs/VirtualMeterTab.vue';
import OfflineMeterTab from './tabs/OfflineMeterTab.vue';
import OfflineMeterFileTab from './tabs/OfflineMeterFileTab.vue';
import BindCommandTab from './tabs/BindCommandTab.vue';

// "Meter" page (menu item /settings/meter), a port of
// views/settings/meter/meter.html + MeterMasterController.
// Seven tabs: meters / bind points / tree view / virtual meters /
// offline meters / offline meter files / bind commands.
// MeterTab broadcasts handleEmitMeterChanged after every CRUD; the legacy
// master forwarded it as handleBroadcastMeterChanged so the bind point,
// tree view, virtual meter and bind command tabs reload their meter lists.
// meterVersion carries that signal, offlineMeterVersion the
// handleEmitOfflineMeterChanged equivalent (virtual meter tab refreshes its
// offline meter variable source).

const { t } = useI18n();

const tabs = [
  { key: 'meter', labelKey: 'SETTING.METER' },
  { key: 'bindpoint', labelKey: 'SETTING.BIND_POINT' },
  { key: 'treeview', labelKey: 'METER.TREE_VIEW' },
  { key: 'virtualmeter', labelKey: 'SETTING.VIRTUAL_METER' },
  { key: 'offlinemeter', labelKey: 'SETTING.OFFLINE_METER' },
  { key: 'offlinemeterfile', labelKey: 'SETTING.OFFLINE_METER_FILE' },
  { key: 'bindcommand', labelKey: 'SETTING.BIND_COMMAND' }
];

const activeTab = ref('meter');
const visited = reactive({
  meter: true,
  bindpoint: false,
  treeview: false,
  virtualmeter: false,
  offlinemeter: false,
  offlinemeterfile: false,
  bindcommand: false
});
const meterVersion = ref(0);
const offlineMeterVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onMeterChanged() {
  meterVersion.value += 1;
}

function onOfflineMeterChanged() {
  offlineMeterVersion.value += 1;
}
</script>
