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
            <div
              v-if="visited.store"
              v-show="activeTab === 'store'"
              class="tab-pane"
              :class="{ active: activeTab === 'store' }"
            >
              <StoreTab
                :store-type-version="storeTypeVersion"
                @changed="onStoreChanged"
              />
            </div>
            <div
              v-if="visited.storetype"
              v-show="activeTab === 'storetype'"
              class="tab-pane"
              :class="{ active: activeTab === 'storetype' }"
            >
              <StoreTypeTab @changed="onStoreTypeChanged" />
            </div>
            <div
              v-if="visited.bindmeter"
              v-show="activeTab === 'bindmeter'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindmeter' }"
            >
              <BindMeterTab
                :active="activeTab === 'bindmeter'"
                :version="storeVersion"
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
                :version="storeVersion"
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
                :version="storeVersion"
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
                :version="storeVersion"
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
                :version="storeVersion"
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
import StoreTab from './tabs/StoreTab.vue';
import StoreTypeTab from './tabs/StoreTypeTab.vue';
import BindMeterTab from './tabs/BindMeterTab.vue';
import BindPointTab from './tabs/BindPointTab.vue';
import BindSensorTab from './tabs/BindSensorTab.vue';
import BindWorkingCalendarTab from './tabs/BindWorkingCalendarTab.vue';
import BindCommandTab from './tabs/BindCommandTab.vue';

// "Store" page (menu item /settings/store), a port of
// views/settings/store/store.html + StoreMasterController.
// Seven tabs: store, store type, bind meter, bind point, bind sensor,
// bind working calendar, bind command.
// StoreTab emits changed -> storeVersion bumps -> all binding tabs reload.
// StoreTypeTab emits changed -> storeTypeVersion bumps -> StoreTab reloads.

const { t } = useI18n();

const tabs = [
  { key: 'store', labelKey: 'COMMON.STORE' },
  { key: 'storetype', labelKey: 'SETTING.STORE_TYPE' },
  { key: 'bindmeter', labelKey: 'SETTING.BIND_METER' },
  { key: 'bindpoint', labelKey: 'SETTING.BIND_POINT' },
  { key: 'bindsensor', labelKey: 'SETTING.BIND_SENSOR' },
  { key: 'bindworkingcalendar', labelKey: 'WORKING_CALENDAR.BIND_WORKING_CALENDAR' },
  { key: 'bindcommand', labelKey: 'SETTING.BIND_COMMAND' }
];

const activeTab = ref('store');
const visited = reactive({
  store: true,
  storetype: false,
  bindmeter: false,
  bindpoint: false,
  bindsensor: false,
  bindworkingcalendar: false,
  bindcommand: false
});
const storeVersion = ref(0);
const storeTypeVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onStoreChanged() {
  storeVersion.value += 1;
}

function onStoreTypeChanged() {
  storeTypeVersion.value += 1;
}
</script>
