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
              v-if="visited.tenant"
              v-show="activeTab === 'tenant'"
              class="tab-pane"
              :class="{ active: activeTab === 'tenant' }"
            >
              <TenantTab
                :tenant-type-version="tenantTypeVersion"
                @changed="onTenantChanged"
              />
            </div>
            <div
              v-if="visited.tenanttype"
              v-show="activeTab === 'tenanttype'"
              class="tab-pane"
              :class="{ active: activeTab === 'tenanttype' }"
            >
              <TenantTypeTab @changed="onTenantTypeChanged" />
            </div>
            <div
              v-if="visited.bindmeter"
              v-show="activeTab === 'bindmeter'"
              class="tab-pane"
              :class="{ active: activeTab === 'bindmeter' }"
            >
              <BindMeterTab
                :active="activeTab === 'bindmeter'"
                :version="tenantVersion"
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
                :version="tenantVersion"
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
                :version="tenantVersion"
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
                :version="tenantVersion"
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
                :version="tenantVersion"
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
import TenantTab from './tabs/TenantTab.vue';
import TenantTypeTab from './tabs/TenantTypeTab.vue';
import BindMeterTab from './tabs/BindMeterTab.vue';
import BindPointTab from './tabs/BindPointTab.vue';
import BindSensorTab from './tabs/BindSensorTab.vue';
import BindWorkingCalendarTab from './tabs/BindWorkingCalendarTab.vue';
import BindCommandTab from './tabs/BindCommandTab.vue';

// "Tenant" page (menu item /settings/tenant), a port of
// views/settings/tenant/tenant.html + TenantMasterController.
// Seven tabs: tenant, tenant type, bind meter, bind point, bind sensor,
// bind working calendar, bind command.
// TenantTab emits changed -> tenantVersion bumps -> all binding tabs reload.
// TenantTypeTab emits changed -> tenantTypeVersion bumps -> TenantTab reloads.

const { t } = useI18n();

const tabs = [
  { key: 'tenant', labelKey: 'COMMON.TENANT' },
  { key: 'tenanttype', labelKey: 'SETTING.TENANT_TYPE' },
  { key: 'bindmeter', labelKey: 'SETTING.BIND_METER' },
  { key: 'bindpoint', labelKey: 'SETTING.BIND_POINT' },
  { key: 'bindsensor', labelKey: 'SETTING.BIND_SENSOR' },
  { key: 'bindworkingcalendar', labelKey: 'WORKING_CALENDAR.BIND_WORKING_CALENDAR' },
  { key: 'bindcommand', labelKey: 'SETTING.BIND_COMMAND' }
];

const activeTab = ref('tenant');
const visited = reactive({
  tenant: true,
  tenanttype: false,
  bindmeter: false,
  bindpoint: false,
  bindsensor: false,
  bindworkingcalendar: false,
  bindcommand: false
});
const tenantVersion = ref(0);
const tenantTypeVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onTenantChanged() {
  tenantVersion.value += 1;
}

function onTenantTypeChanged() {
  tenantTypeVersion.value += 1;
}
</script>
