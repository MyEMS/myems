<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('METER.TREE_VIEW_DESCRIPTION')"
      :more-text="t('METER.TREE_VIEW_DESCRIPTION_MORE')"
    />
    <div class="row">
      <div class="col-lg-3">
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('SETTING.SELECT_METER') }}
          </div>
          <div
            class="panel-body"
            style="overflow: auto; max-height: 700px"
          >
            <!-- legacy #metertree (jstree with multiple=false and root nodes
                 opened); replaced by the recursive MeterTreeNode -->
            <MeterTreeNode
              v-for="root in tree"
              :key="root.id"
              :node="root"
              :selected-id="selectedId"
              :depth="0"
              @select="onSelect"
            />
          </div>
        </div>
      </div>
      <div class="col-lg-9">
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('METER.CHILD_METERS') }}
          </div>
          <div class="panel-body">
            <DataTable
              :columns="columns"
              :rows="submeters"
            >
              <template #cell-energy_category="{ row }">
                {{ row.energy_category ? row.energy_category.name : '' }}
              </template>
              <template #cell-energy_item="{ row }">
                {{ row.energy_item ? row.energy_item.name : '' }}
              </template>
              <template #cell-is_counted="{ row }">
                {{ row.is_counted === false ? t('SETTING.NO') : t('SETTING.YES') }}
              </template>
              <template #cell-is_enabled="{ row }">
                {{ row.is_enabled === false ? t('SETTING.NO') : t('SETTING.YES') }}
              </template>
              <template #cell-cost_center="{ row }">
                {{ row.cost_center ? row.cost_center.name : '' }}
              </template>
              <template #cell-master_meter="{ row }">
                {{ row.master_meter ? row.master_meter.name : '' }}
              </template>
              <template #cell-description="{ row }">
                {{ row.description }}
              </template>
            </DataTable>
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
import DataTable from '@/components/DataTable.vue';
import MeterTreeNode from './MeterTreeNode.vue';
import { listMeters, listMeterSubmeters } from '@/api/meter';

// Tree view tab, a port of meter.html (third uib-tab) +
// MeterController (the #metertree instance). Meters whose master_meter is
// null are roots; selecting a node loads GET /meters/{id}/submeters into the
// right table (jstree changed.jstree handler). The legacy instance was
// lazy-initialized on first tab selection and refreshed by
// handleBroadcastMeterChanged; the visited map in MeterView mounts this
// component lazily and the version prop carries the broadcast.

const props = defineProps({
  version: { type: Number, default: 0 }
});

const { t } = useI18n();

const meters = ref([]);
const tree = ref([]);
const selectedId = ref(null);
const submeters = ref([]);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'energy_category', label: t('SETTING.CATEGORY') },
  { key: 'energy_item', label: t('SETTING.ENERGY_ITEM') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'is_counted', label: t('SETTING.IS_INPUT_COUNTED') },
  { key: 'is_enabled', label: t('SETTING.IS_ENABLED') },
  { key: 'hourly_low_limit', label: t('METER.HOURLY_LOW_LIMIT') },
  { key: 'hourly_high_limit', label: t('METER.HOURLY_HIGH_LIMIT') },
  { key: 'cost_center', label: t('SETTING.COSTCENTER') },
  { key: 'master_meter', label: t('METER.MASTER_METER') },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' }
]);

// legacy jstree nodes: parent '#' for root meters, otherwise the master meter
// id; a meter whose master meter is missing from the list is kept visible as
// a root instead of being dropped by jstree.
function buildTree(list) {
  const nodes = new Map();
  list.forEach((meter) => {
    nodes.set(meter.id, { id: meter.id, name: meter.name, children: [] });
  });
  const roots = [];
  list.forEach((meter) => {
    const node = nodes.get(meter.id);
    const parent = meter.master_meter ? nodes.get(meter.master_meter.id) : null;
    if (parent && parent !== node) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

function loadSubmeters(meterId) {
  listMeterSubmeters(meterId)
    .then((response) => {
      submeters.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadMeters() {
  listMeters()
    .then((response) => {
      meters.value = response.status === 200 ? response.data : [];
      tree.value = buildTree(meters.value);
      // keep the current selection across refreshes, like the legacy tree
      // kept its state when only the data was replaced
      if (selectedId.value !== null) {
        const exists = meters.value.some((meter) => meter.id === selectedId.value);
        if (exists) {
          loadSubmeters(selectedId.value);
        } else {
          selectedId.value = null;
          submeters.value = [];
        }
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onSelect(meterId) {
  selectedId.value = meterId;
  loadSubmeters(meterId);
}

// legacy handleBroadcastMeterChanged: refreshMeterTree()
watch(
  () => props.version,
  () => {
    loadMeters();
  }
);

onMounted(() => {
  loadMeters();
});
</script>
