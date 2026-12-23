<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('ENERGY_FLOW_DIAGRAM.PREVIEW_DESCRIPTION')"
      :more-text="t('ENERGY_FLOW_DIAGRAM.PREVIEW_DESCRIPTION_MORE')"
    />
    <div class="row">
      <div class="col-lg-3">
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('COMMON.ENERGY_FLOW_DIAGRAM') }}
          </div>
          <div class="panel-body">
            <form
              role="form"
              @submit.prevent
            >
              <div class="form-group no-margin">
                <label>{{ t('ENERGY_FLOW_DIAGRAM.SELECT_ENERGY_FLOW_DIAGRAM') }}</label>
                <select
                  class="form-control"
                  :value="currentDiagram ? String(currentDiagram.id) : ''"
                  @change="onDiagramChange"
                >
                  <option
                    value=""
                    disabled
                    hidden
                  >
                    {{ t('COMMON.PLACEHOLDER') }}
                  </option>
                  <option
                    v-for="diagram in diagrams"
                    :key="diagram.id"
                    :value="String(diagram.id)"
                  >
                    {{ diagram.name }}
                  </option>
                </select>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="col-lg-9">
        <div class="panel panel-primary">
          <div class="panel-heading">
            {{ (currentDiagram ? currentDiagram.name : '') + t('ENERGY_FLOW_DIAGRAM.N_S_PREVIEW') }}
          </div>
          <div class="panel-body">
            <SankeyChart
              :title="currentDiagram ? currentDiagram.name : ''"
              :data="chartData"
              :empty-text="t('COMMON.PLACEHOLDER')"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import SankeyChart from '@/components/SankeyChart.vue';
import { listEnergyFlowDiagrams } from '@/api/energyflowdiagram';

// Preview tab, a port of energyflowdiagram.html (preview uib-tab) +
// EnergyFlowDiagramPreviewController.
// The legacy controller rendered <highchart config="energyFlowChart"> with a
// sankey series; SankeyChart.vue replaces it with a zero-dependency SVG.
// Weights stay the legacy placeholder values: Math.floor(Math.random() * 100),
// so the diagram only shows the node/link topology, not real meter values.
// The links come from the nested "links" array that GET /energyflowdiagrams
// already returns (the legacy controller defined but never called
// getLinksByEnergyFlowDiagramID).
// On reload the selection is re-resolved by id so the chart picks up fresh
// links (the legacy controller kept the stale object reference).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 },
  linkVersion: { type: Number, default: 0 }
});

const { t } = useI18n();

const diagrams = ref([]);
const currentDiagram = ref(null);

const chartData = computed(() => {
  const links = currentDiagram.value ? currentDiagram.value.links : null;
  if (!links) return [];
  return links
    .filter((link) => link && link.source_node && link.target_node)
    .map((link) => [
      link.source_node.name,
      link.target_node.name,
      Math.floor(Math.random() * 100)
    ]);
});

function loadDiagrams() {
  const selectedId = currentDiagram.value ? currentDiagram.value.id : null;
  listEnergyFlowDiagrams()
    .then((response) => {
      diagrams.value = response.status === 200 ? response.data : [];
      if (selectedId !== null) {
        currentDiagram.value =
          diagrams.value.find((item) => item.id === selectedId) || null;
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onDiagramChange(event) {
  const value = event.target.value;
  currentDiagram.value =
    value === '' ? null : diagrams.value.find((item) => String(item.id) === value) || null;
}

watch(() => props.version, () => {
  loadDiagrams();
});

watch(() => props.linkVersion, () => {
  loadDiagrams();
});

onMounted(() => {
  loadDiagrams();
});
</script>
