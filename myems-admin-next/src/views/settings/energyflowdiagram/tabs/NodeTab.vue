<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('ENERGY_FLOW_DIAGRAM.NODE_DESCRIPTION')"
      :more-text="t('ENERGY_FLOW_DIAGRAM.NODE_DESCRIPTION_MORE')"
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
                <!-- Legacy ui-select semantics: the placeholder is only the
                     toggle-box hint and never appears as a choice row, so the
                     option is hidden. No auto-select on load. -->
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
            {{ (currentDiagram ? currentDiagram.name : '') + t('ENERGY_FLOW_DIAGRAM.N_S_NODE') }}
          </div>
          <div class="panel-body">
            <!-- legacy ng-show="is_show_add_node": only after a diagram is picked -->
            <a
              v-if="currentDiagram"
              v-write
              class="btn btn-primary btn-rounded btn-outline"
              href="#"
              @click.prevent="addNode"
            >
              <i class="fa fa-plus-circle" />
              {{ t('ENERGY_FLOW_DIAGRAM.ADD_NODE') }}
            </a>
            <DataTable
              :columns="columns"
              :rows="nodes"
            >
              <template #cell-action="{ row }">
                <a
                  v-write
                  class="btn btn-primary btn-rounded btn-xs"
                  href="#"
                  @click.prevent="editNode(row)"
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

    <EnergyFlowDiagramNodeModal
      v-if="modal"
      :operation="modal.operation"
      :node="modal.node"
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
import EnergyFlowDiagramNodeModal from '@/components/modals/EnergyFlowDiagramNodeModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listEnergyFlowDiagrams,
  listEnergyFlowDiagramNodes,
  createEnergyFlowDiagramNode,
  updateEnergyFlowDiagramNode,
  deleteEnergyFlowDiagramNode
} from '@/api/energyflowdiagram';

// Node tab, a port of energyflowdiagram.html (node uib-tab) +
// EnergyFlowDiagramNodeController.
// A left diagram select drives the right node table; the add button only
// appears once a diagram is chosen (legacy is_show_add_node).
// CRUD emits node-changed (legacy handleEmitEnergyFlowDiagramNodeChanged) and
// the diagram list reloads when diagramVersion bumps.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});
const emit = defineEmits(['node-changed']);

const { t } = useI18n();
const toaster = useToaster();

const diagrams = ref([]);
const currentDiagram = ref(null);
const nodes = ref([]);

const modal = ref(null);
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('ENERGY_FLOW_DIAGRAM.NODE_ID'), numeric: true },
  { key: 'name', label: t('ENERGY_FLOW_DIAGRAM.NODE_NAME') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadDiagrams() {
  listEnergyFlowDiagrams()
    .then((response) => {
      diagrams.value = response.status === 200 ? response.data : [];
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

function onDiagramChange(event) {
  const value = event.target.value;
  const diagram =
    value === '' ? null : diagrams.value.find((item) => String(item.id) === value) || null;
  currentDiagram.value = diagram;
  if (diagram && diagram.id) {
    loadNodes(diagram.id);
  } else {
    nodes.value = [];
  }
}

function addNode() {
  modal.value = { operation: 'add', node: null };
}

function editNode(row) {
  modal.value = { operation: 'edit', node: row };
}

function onModalSave(node) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  if (!currentDiagram.value) return;
  const template = t('ENERGY_FLOW_DIAGRAM.NODE');
  const request = isEdit
    ? updateEnergyFlowDiagramNode(currentDiagram.value.id, node)
    : createEnergyFlowDiagramNode(currentDiagram.value.id, node);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadNodes(currentDiagram.value.id);
      emit('node-changed');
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
  const template = t('ENERGY_FLOW_DIAGRAM.NODE');
  deleteEnergyFlowDiagramNode(currentDiagram.value.id, row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadNodes(currentDiagram.value.id);
      emit('node-changed');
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

onMounted(() => {
  loadDiagrams();
});
</script>
