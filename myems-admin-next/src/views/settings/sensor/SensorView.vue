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
                 visited map reproduces that so the bind point tab does not
                 fetch sensors / data sources before it is opened. -->
            <div
              v-if="visited.sensor"
              v-show="activeTab === 'sensor'"
              class="tab-pane"
              :class="{ active: activeTab === 'sensor' }"
            >
              <SensorTab @changed="onSensorChanged" />
            </div>
            <div
              v-if="visited.bindpoint"
              v-show="activeTab === 'bindpoint'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindpoint' }"
            >
              <SensorBindPointTab
                :active="activeTab === 'bindpoint'"
                :version="sensorVersion"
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
import SensorTab from './tabs/SensorTab.vue';
import SensorBindPointTab from './tabs/SensorBindPointTab.vue';

// "Sensor" page (menu item /settings/sensor), a port of
// views/settings/sensor/sensor.html + SensorMasterController.
// Two tabs: sensors / bind points.
// SensorTab broadcasts handleEmitSensorChanged after every CRUD; the legacy
// master forwarded it as handleBroadcastSensorChanged so the bind point tab
// reloads its sensor list and the bound points of the current selection.
// sensorVersion carries that signal.

const { t } = useI18n();

const tabs = [
  { key: 'sensor', labelKey: 'COMMON.SENSOR' },
  { key: 'bindpoint', labelKey: 'SETTING.BIND_POINT' }
];

const activeTab = ref('sensor');
const visited = reactive({
  sensor: true,
  bindpoint: false
});
const sensorVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onSensorChanged() {
  sensorVersion.value += 1;
}
</script>
