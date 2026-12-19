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
              v-if="visited.svg"
              v-show="activeTab === 'svg'"
              class="tab-pane"
              :class="{ active: activeTab === 'svg' }"
            >
              <SvgTab @changed="onSvgChanged" />
            </div>
            <div
              v-if="visited.preview"
              v-show="activeTab === 'preview'"
              class="tab-pane"
              :class="{ active: activeTab === 'preview' }"
            >
              <PreviewTab
                :active="activeTab === 'preview'"
                :version="svgVersion"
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
import SvgTab from './tabs/SvgTab.vue';
import PreviewTab from './tabs/PreviewTab.vue';

// "SVG" page (menu item /settings/svg), a port of
// views/settings/svg/svg.html + SVGMasterController.
// Two tabs: svg (list CRUD) and preview. The master controller relays
// handleEmitSVGChanged -> handleBroadcastSVGChanged, so an SVG CRUD on the
// list tab makes the preview tab reload its select; the view bumps svgVersion.

const { t } = useI18n();

const tabs = [
  { key: 'svg', labelKey: 'COMMON.SVG' },
  { key: 'preview', labelKey: 'SVG.PREVIEW' }
];

const activeTab = ref('svg');
const visited = reactive({
  svg: true,
  preview: false
});
const svgVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onSvgChanged() {
  svgVersion.value += 1;
}
</script>
