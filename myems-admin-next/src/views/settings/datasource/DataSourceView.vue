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
                 visited map reproduces that, so the point tab and the 8s
                 repair-file polling do not start before their tab is opened. -->
            <div
              v-if="visited.datasource"
              v-show="activeTab === 'datasource'"
              class="tab-pane"
              :class="{ active: activeTab === 'datasource' }"
            >
              <DataSourceTab @changed="onDataSourceChanged" />
            </div>
            <div
              v-if="visited.point"
              v-show="activeTab === 'point'"
              class="tab-pane"
              :class="{ active: activeTab === 'point' }"
            >
              <PointTab :version="dataSourceVersion" />
            </div>
            <div
              v-if="visited.datarepairfile"
              v-show="activeTab === 'datarepairfile'"
              class="tab-pane"
              :class="{ active: activeTab === 'datarepairfile' }"
            >
              <DataRepairFileTab />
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
import DataSourceTab from './tabs/DataSourceTab.vue';
import PointTab from './tabs/PointTab.vue';
import DataRepairFileTab from './tabs/DataRepairFileTab.vue';

// "Data Source" page (menu item /settings/datasource), a port of
// views/settings/datasource/datasource.html + DataSourceMasterController.
// Three tabs: data sources / points / data repair files. DataSourceTab
// broadcasts handleEmitDataSourceChanged after every CRUD; the legacy master
// forwarded it as handleBroadcastDataSourceChanged so the point tab reloads
// its data source dropdown (and keeps the current selection when it still
// exists). dataSourceVersion carries that signal to PointTab.

const { t } = useI18n();

const tabs = [
  { key: 'datasource', labelKey: 'COMMON.DATA_SOURCE' },
  { key: 'point', labelKey: 'SETTING.POINT' },
  { key: 'datarepairfile', labelKey: 'SETTING.DATA_REPAIR_FILE' }
];

const activeTab = ref('datasource');
const visited = reactive({ datasource: true, point: false, datarepairfile: false });
const dataSourceVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onDataSourceChanged() {
  dataSourceVersion.value += 1;
}
</script>
