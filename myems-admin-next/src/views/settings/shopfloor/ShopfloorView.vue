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
              v-if="visited.shopfloor"
              v-show="activeTab === 'shopfloor'"
              class="tab-pane"
              :class="{ active: activeTab === 'shopfloor' }"
            >
              <ShopfloorTab @changed="onShopfloorChanged" />
            </div>
            <div
              v-if="visited.bindmeter"
              v-show="activeTab === 'bindmeter'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindmeter' }"
            >
              <BindMeterTab
                :active="activeTab === 'bindmeter'"
                :version="shopfloorVersion"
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
                :version="shopfloorVersion"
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
                :version="shopfloorVersion"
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
                :version="shopfloorVersion"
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
                :version="shopfloorVersion"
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
                :version="shopfloorVersion"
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
import ShopfloorTab from './tabs/ShopfloorTab.vue';
import BindMeterTab from './tabs/BindMeterTab.vue';
import BindEquipmentTab from './tabs/BindEquipmentTab.vue';
import BindPointTab from './tabs/BindPointTab.vue';
import BindSensorTab from './tabs/BindSensorTab.vue';
import BindWorkingCalendarTab from './tabs/BindWorkingCalendarTab.vue';
import BindCommandTab from './tabs/BindCommandTab.vue';

// "Shopfloor" page (menu item /settings/shopfloor), a port of
// views/settings/shopfloor/shopfloor.html + ShopfloorMasterController.
// Seven tabs: shopfloor, bind meter, bind equipment, bind point, bind sensor,
// bind working calendar, bind command. Unlike store/tenant there is no type
// tab, so only one version ref (shopfloorVersion) is broadcast to every
// binding tab; ShopfloorTab emits changed -> shopfloorVersion bumps -> reloads.

const { t } = useI18n();

const tabs = [
  { key: 'shopfloor', labelKey: 'COMMON.SHOPFLOOR' },
  { key: 'bindmeter', labelKey: 'SETTING.BIND_METER' },
  { key: 'bindequipment', labelKey: 'SHOPFLOOR.BIND_EQUIPMENT' },
  { key: 'bindpoint', labelKey: 'SETTING.BIND_POINT' },
  { key: 'bindsensor', labelKey: 'SETTING.BIND_SENSOR' },
  { key: 'bindworkingcalendar', labelKey: 'WORKING_CALENDAR.BIND_WORKING_CALENDAR' },
  { key: 'bindcommand', labelKey: 'SETTING.BIND_COMMAND' }
];

const activeTab = ref('shopfloor');
const visited = reactive({
  shopfloor: true,
  bindmeter: false,
  bindequipment: false,
  bindpoint: false,
  bindsensor: false,
  bindworkingcalendar: false,
  bindcommand: false
});
const shopfloorVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onShopfloorChanged() {
  shopfloorVersion.value += 1;
}
</script>
