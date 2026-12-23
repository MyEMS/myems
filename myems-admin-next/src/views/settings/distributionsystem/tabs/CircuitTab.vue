<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_DESCRIPTION')"
      :more-text="t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_DESCRIPTION_MORE')"
    />
    <div class="row">
      <div class="col-lg-3">
        <div class="panel panel-info">
          <div class="panel-heading">
            {{ t('COMMON.DISTRIBUTION_SYSTEM') }}
          </div>
          <div class="panel-body">
            <form
              role="form"
              @submit.prevent
            >
              <div class="form-group no-margin">
                <label>{{ t('DISTRIBUTION_SYSTEM.SELECT_DISTRIBUTION_SYSTEM') }}</label>
                <select
                  class="form-control"
                  :value="currentSystem ? String(currentSystem.id) : ''"
                  @change="onSystemChange"
                >
                  <option
                    value=""
                    disabled
                    hidden
                  >
                    {{ t('COMMON.PLACEHOLDER') }}
                  </option>
                  <option
                    v-for="system in systems"
                    :key="system.id"
                    :value="String(system.id)"
                  >
                    {{ system.name }}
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
            {{ (currentSystem ? currentSystem.name : '') + t('DISTRIBUTION_SYSTEM.N_S_DISTRIBUTION_CIRCUIT') }}
          </div>
          <div class="panel-body">
            <a
              v-if="currentSystem"
              v-write
              class="btn btn-primary btn-rounded btn-outline"
              href="#"
              @click.prevent="addCircuit"
            >
              <i class="fa fa-plus-circle" />
              {{ t('DISTRIBUTION_SYSTEM.ADD_DISTRIBUTION_CIRCUIT') }}
            </a>
            <DataTable
              :columns="columns"
              :rows="circuits"
            >
              <template #cell-action="{ row }">
                <a
                  v-write
                  class="btn btn-primary btn-rounded btn-xs"
                  href="#"
                  @click.prevent="editCircuit(row)"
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

    <DistributionCircuitModal
      v-if="modal"
      :operation="modal.operation"
      :circuit="modal.circuit"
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
import DistributionCircuitModal from '@/components/modals/DistributionCircuitModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listDistributionSystems,
  listCircuitsBySystem,
  createCircuit,
  updateCircuit,
  deleteCircuit
} from '@/api/distributionsystem';

// Distribution circuit tab, a port of distributionsystem.html (Distribution
// Circuit uib-tab) + DistributionCircuitController.
// Left panel selects a distribution system (default no selection, placeholder
// hidden), right panel lists that system's circuits with an 8-column table and
// add/edit/delete. The add button only shows once a system is chosen (legacy
// is_show_add_distribution_circuit). CRUD emits "changed" to bump
// circuitVersion (handleEmitDistributionCircuitChanged) so the bind point tab
// reloads its circuit list; a system change bumps systemVersion so this tab
// reloads its system select.

const props = defineProps({
  active: { type: Boolean, default: false },
  version: { type: Number, default: 0 }
});
const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const systems = ref([]);
const currentSystem = ref(null);
const circuits = ref([]);

const modal = ref(null);
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_ID'), numeric: true },
  { key: 'name', label: t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_NAME') },
  { key: 'distribution_room', label: t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_DISTRIBUTION_ROOM') },
  { key: 'switchgear', label: t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_SWITCHGEAR') },
  { key: 'peak_load', label: t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_PEAK_LOAD') },
  { key: 'peak_current', label: t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_PEAK_CURRENT') },
  { key: 'customers', label: t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_CUSTOMERS') },
  { key: 'meters', label: t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_METERS') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadSystems() {
  const selectedId = currentSystem.value ? currentSystem.value.id : null;
  listDistributionSystems()
    .then((response) => {
      systems.value = response.status === 200 ? response.data : [];
      if (selectedId !== null) {
        currentSystem.value = systems.value.find((item) => item.id === selectedId) || null;
        if (currentSystem.value) loadCircuits(currentSystem.value.id);
      }
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadCircuits(systemId) {
  listCircuitsBySystem(systemId)
    .then((response) => {
      circuits.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function onSystemChange(event) {
  const value = event.target.value;
  currentSystem.value =
    value === '' ? null : systems.value.find((item) => String(item.id) === value) || null;
  circuits.value = [];
  if (currentSystem.value) loadCircuits(currentSystem.value.id);
}

function addCircuit() {
  modal.value = { operation: 'add', circuit: null };
}

function editCircuit(row) {
  modal.value = { operation: 'edit', circuit: row };
}

function onModalSave(circuit) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const payload = { ...circuit, distribution_system_id: currentSystem.value.id };
  const template = t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT');
  const request = isEdit ? updateCircuit(payload) : createCircuit(payload);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadCircuits(currentSystem.value.id);
      emit('changed');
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
  const template = t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT');
  deleteCircuit(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      if (currentSystem.value) loadCircuits(currentSystem.value.id);
      emit('changed');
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

watch(() => props.active, (val) => {
  if (val) loadSystems();
});

// version = systemVersion: a system CRUD reloads the select here.
watch(() => props.version, () => {
  loadSystems();
});

onMounted(() => {
  loadSystems();
});
</script>
