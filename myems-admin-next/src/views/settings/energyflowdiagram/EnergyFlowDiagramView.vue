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
              v-if="visited.energyflowdiagram"
              v-show="activeTab === 'energyflowdiagram'"
              class="tab-pane"
              :class="{ active: activeTab === 'energyflowdiagram' }"
            >
              <EnergyFlowDiagramTab @changed="onDiagramChanged" />
            </div>
            <div
              v-if="visited.node"
              v-show="activeTab === 'node'"
              class="tab-pane"
              :class="{ active: activeTab === 'node' }"
            >
              <NodeTab
                :active="activeTab === 'node'"
                :version="diagramVersion"
                @node-changed="onNodeChanged"
              />
            </div>
            <div
              v-if="visited.link"
              v-show="activeTab === 'link'"
              class="tab-pane"
              :class="{ active: activeTab === 'link' }"
            >
              <LinkTab
                :active="activeTab === 'link'"
                :version="diagramVersion"
                :node-version="nodeVersion"
                @link-changed="onLinkChanged"
              />
            </div>
            <div
              v-if="visited.preview"
              v-show="activeTab === 'preview'"
              class="tab-pane"
              :class="{ active: activeTab === 'preview' }"
            >
              <PreviewTab
                :active="activeTab === 'preview'"
                :version="diagramVersion"
                :link-version="linkVersion"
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
import EnergyFlowDiagramTab from './tabs/EnergyFlowDiagramTab.vue';
import NodeTab from './tabs/NodeTab.vue';
import LinkTab from './tabs/LinkTab.vue';
import PreviewTab from './tabs/PreviewTab.vue';

// "Energy Flow Diagram" page (menu item /settings/energyflowdiagram), a port of
// views/settings/energyflowdiagram/energyflowdiagram.html +
// EnergyFlowDiagramMasterController.
// Four tabs: energy flow diagram, node, link, preview.
// The master controller relays three broadcasts:
//   handleBroadcastEnergyFlowDiagramChanged -> node / link / preview reload
//   handleBroadcastEnergyFlowDiagramNodeChanged -> link reloads its node list
//   handleBroadcastEnergyFlowDiagramLinkChanged -> preview reloads + redraws
// so each tab emits its own change and the view bumps the matching version ref.

const { t } = useI18n();

const tabs = [
  { key: 'energyflowdiagram', labelKey: 'COMMON.ENERGY_FLOW_DIAGRAM' },
  { key: 'node', labelKey: 'ENERGY_FLOW_DIAGRAM.NODE' },
  { key: 'link', labelKey: 'ENERGY_FLOW_DIAGRAM.LINK' },
  { key: 'preview', labelKey: 'ENERGY_FLOW_DIAGRAM.PREVIEW' }
];

const activeTab = ref('energyflowdiagram');
const visited = reactive({
  energyflowdiagram: true,
  node: false,
  link: false,
  preview: false
});
const diagramVersion = ref(0);
const nodeVersion = ref(0);
const linkVersion = ref(0);

function activate(key) {
  activeTab.value = key;
  visited[key] = true;
}

function onDiagramChanged() {
  diagramVersion.value += 1;
}

function onNodeChanged() {
  nodeVersion.value += 1;
}

function onLinkChanged() {
  linkVersion.value += 1;
}
</script>
