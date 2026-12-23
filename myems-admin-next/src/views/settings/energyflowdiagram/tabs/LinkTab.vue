<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('ENERGY_FLOW_DIAGRAM.LINK_DESCRIPTION')"
      :more-text="t('ENERGY_FLOW_DIAGRAM.LINK_DESCRIPTION_MORE')"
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
            {{ (currentDiagram ? currentDiagram.name : '') + t('ENERGY_FLOW_DIAGRAM.N_S_LINK') }}
          </div>
          <div class="panel-body">
            <a
              v-if="currentDiagram"
              v-write
              class="btn btn-primary btn-rounded btn-outline"
              href="#"
              @click.prevent="addLink"
            >
              <i class="fa fa-plus-circle" />
              {{ t('ENERGY_FLOW_DIAGRAM.ADD_LINK') }}
            </a>
            <DataTable
              :columns="columns"
              :rows="links"
            >
              <template #cell-source_node="{ row }">
                {{ row.source_node ? row.source_node.name : '' }}
              </template>
              <template #cell-target_node="{ row }">
                {{ row.target_node ? row.target_node.name : '' }}
              </template>
              <template #cell-meter="{ row }">
                {{ showMeter(row) }}
              </template>
              <template #cell-action="{ row }">
                <a
                  v-write
                  class="btn btn-primary btn-rounded btn-xs"
                  href="#"
                  @click.prevent="editLink(row)"
                >{{ t('SETTING.EDIT') }}</a>
                <a
                  v-write
                  class="btn btn-danger btn-rounded btn-xs"
                  href="#"
                  style="margin-left:4px"
                  @click.prevent="confirmDelete(row)"
                >{{ t('SETTING.DELETE') }}</a>
              </template>
            </DataTable>
          </div>
        </div>
      </div>
    </div>

    <EnergyFlowDiagramLinkModal
      v-if="modal"
      :operation="modal.operation"
      :link="modal.link"
      :nodes="nodes"
      :mergedmeters="mergedmeters"
      @save="onModalSave"
      @cancel="modal = null"
    />

    <AppConfirm
      v-if="deleting"
      :title="t('SWEET.TITLE')"
      :text="t('SWEET.TEXT')"
      :confirm-text="t('SWEET.CONFIRM_BUTTON_TEXT')"
      :cancel-text="t('SWEET.CANCEL_BUTTON_TEXT')"
      @confirm="onDeleteConfirmed"
      @cancel="deleting = null"
    />
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import EnergyFlowDiagramLinkModal from '@/components/modals/EnergyFlowDiagramLinkModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listMeters, listVirtualMeters, listOfflineMeters } from '@/api/meter';
import {
  listEnergyFlowDiagrams,
  listEnergyFlowDiagramNodes,
  listEnergyFlowDiagramLinks,
  createEnergyFlowDiagramLink,
  updateEnergyFlowDiagramLink,
  deleteEnergyFlowDiagramLink
} from '@/api/energyflowdiagram';

// Link tab, a port of energyflowdiagram.html (link uib-tab) +
// EnergyFlowDiagramLinkController.
// Selecting a diagram loads both its links and its nodes (the modal needs the
// node list). The meter dropdown merges meters / offline meters / virtual
// meters with the legacy "meter/", "offlinemeter/", "virtualmeter/" name
// prefixes and binds by uuid.
// CRUD emits link-changed (legacy handleEmitEnergyFlowDiagramLinkChanged);
// the node list reloads when nodeVersion bumps
// (legacy handleBroadcastEnergyFlowDiagramNodeChanged).

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 },
  nodeVersion: { type: Number, default: 0 }
});
const emit = defineEmits(['link-changed']);

const { t } = useI18n();
const toaster = useToaster();

const diagrams = ref([]);
const currentDiagram = ref(null);
const links = ref([]);
const nodes = ref([]);
const mergedmeters = ref([]);

const modal = ref(null);
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('ENERGY_FLOW_DIAGRAM.LINK_ID'), numeric: true },
  { key: 'source_node', label: t('ENERGY_FLOW_DIAGRAM.SOURCE_NODE') },
  { key: 'target_node', label: t('ENERGY_FLOW_DIAGRAM.TARGET_NODE') },
  { key: 'meter', label: t('ENERGY_FLOW_DIAGRAM.METER') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

// legacy showEnergyFlowDiagramMeter: "(type)name", "-" when no meter
function showMeter(link) {
  if (!link || !link.meter) return '-';
  return '(' + link.meter.type + ')' + link.meter.name;
}

function loadDiagrams() {
  listEnergyFlowDiagrams()
    .then((response) => {
      diagrams.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadLinks(diagramId) {
  listEnergyFlowDiagramLinks(diagramId)
    .then((response) => {
      links.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadNodes(diagramId) {
  listEnergyFlowDiagramNodes(diagramId)
    .then((response) => {
      nodes.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function collect(list, prefix, bucket) {
  (list || []).forEach((item) => {
    bucket.push({ uuid: item.uuid, name: prefix + item.name });
  });
}

function loadMergedMeters() {
  const bucket = [];
  Promise.all([
    listMeters().then((r) => (r.status === 200 ? r.data : [])).catch((err) => {
      notifyLoadError(err);
      throw err;
    }),
    listOfflineMeters().then((r) => (r.status === 200 ? r.data : [])).catch((err) => {
      notifyLoadError(err);
      throw err;
    }),
    listVirtualMeters().then((r) => (r.status === 200 ? r.data : [])).catch((err) => {
      notifyLoadError(err);
      throw err;
    })
  ]).then(([meters, offlinemeters, virtualmeters]) => {
    collect(meters, 'meter/', bucket);
    collect(offlinemeters, 'offlinemeter/', bucket);
    collect(virtualmeters, 'virtualmeter/', bucket);
    mergedmeters.value = bucket;
  }).catch(() => {
    // Keep the previous merged meter list when any source fails to load.
  });
}

function onDiagramChange(event) {
  const value = event.target.value;
  const diagram =
    value === '' ? null : diagrams.value.find((item) => String(item.id) === value) || null;
  currentDiagram.value = diagram;
  if (diagram && diagram.id) {
    loadLinks(diagram.id);
    loadNodes(diagram.id);
  } else {
    links.value = [];
    nodes.value = [];
  }
}

function addLink() {
  modal.value = { operation: 'add', link: null };
}

function editLink(row) {
  modal.value = { operation: 'edit', link: row };
}

function onModalSave(link) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  if (!currentDiagram.value) return;
  const template = t('ENERGY_FLOW_DIAGRAM.LINK');
  const request = isEdit
    ? updateEnergyFlowDiagramLink(currentDiagram.value.id, link)
    : createEnergyFlowDiagramLink(currentDiagram.value.id, link);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadLinks(currentDiagram.value.id);
      emit('link-changed');
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t(isEdit ? 'TOASTER.ERROR_UPDATE_BODY' : 'TOASTER.ERROR_ADD_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function confirmDelete(row) {
  deleting.value = row;
}

function onDeleteConfirmed() {
  const row = deleting.value;
  deleting.value = null;
  if (!currentDiagram.value) return;
  const template = t('ENERGY_FLOW_DIAGRAM.LINK');
  deleteEnergyFlowDiagramLink(currentDiagram.value.id, row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadLinks(currentDiagram.value.id);
      emit('link-changed');
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_DELETE_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

watch(() => props.version, () => {
  loadDiagrams();
});

// legacy handleBroadcastEnergyFlowDiagramNodeChanged (guarded: the legacy
// controller would throw when no diagram is selected yet)
watch(() => props.nodeVersion, () => {
  if (currentDiagram.value && currentDiagram.value.id) {
    loadNodes(currentDiagram.value.id);
  }
});

onMounted(() => {
  loadDiagrams();
  loadMergedMeters();
});
</script>
