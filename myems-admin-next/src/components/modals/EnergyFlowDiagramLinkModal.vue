<template>
  <!-- Add/edit dialog for one energy flow diagram link, a port of
       views/settings/energyflowdiagram/energyflowdiagramlink.model.html +
       ModalAdd/EditEnergyFlowDiagramLinkCtrl.
       Required: source node, target node, meter.
       Save stays disabled while source === target (legacy ng-disabled).
       The payload carries both the nested objects and the flattened
       source_node_id / target_node_id / meter_uuid the API reads. -->
  <div
    class="modal myems-modal"
    tabindex="-1"
    role="dialog"
    style="display: block"
    @click.self="cancel"
  >
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="inmodal">
          <div class="modal-header">
            <h4 class="modal-title">
              {{ t(operation === 'add' ? 'ENERGY_FLOW_DIAGRAM.ADD_LINK' : 'ENERGY_FLOW_DIAGRAM.EDIT_LINK') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('ENERGY_FLOW_DIAGRAM.LINK_DIALOG_DESCRIPTION')"
              :more-text="t('ENERGY_FLOW_DIAGRAM.LINK_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              novalidate
              @submit.prevent
            >
              <!-- source node -->
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('ENERGY_FLOW_DIAGRAM.SOURCE_NODE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <select
                    v-model.number="model.source_node_id"
                    class="form-control"
                    required
                    @change="dirty.source = true"
                  >
                    <option
                      :value="null"
                      disabled
                    >
                      {{ t('SETTING.SELECT_ENERGY_FLOW_DIAGRAM_SOURCE_NODE_PLACEHOLDER') }}
                    </option>
                    <option
                      v-for="node in nodes"
                      :key="node.id"
                      :value="node.id"
                    >
                      {{ node.name }}
                    </option>
                  </select>
                  <div
                    v-if="dirty.source && model.source_node_id === null"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('ENERGY_FLOW_DIAGRAM.SELECT_SOURCE_NODE') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <!-- target node -->
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('ENERGY_FLOW_DIAGRAM.TARGET_NODE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <select
                    v-model.number="model.target_node_id"
                    class="form-control"
                    required
                    @change="dirty.target = true"
                  >
                    <option
                      :value="null"
                      disabled
                    >
                      {{ t('SETTING.SELECT_ENERGY_FLOW_DIAGRAM_TARGET_NODE_PLACEHOLDER') }}
                    </option>
                    <option
                      v-for="node in nodes"
                      :key="node.id"
                      :value="node.id"
                    >
                      {{ node.name }}
                    </option>
                  </select>
                  <div
                    v-if="dirty.target && model.target_node_id === null"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('ENERGY_FLOW_DIAGRAM.SELECT_TARGET_NODE') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <!-- meter -->
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('ENERGY_FLOW_DIAGRAM.METER') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <select
                    v-model="model.meter_uuid"
                    class="form-control"
                    required
                  >
                    <option
                      :value="null"
                      disabled
                    >
                      {{ t('SETTING.SELECT_ENERGY_FLOW_DIAGRAM_METER_PLACEHOLDER') }}
                    </option>
                    <option
                      v-for="meter in mergedmeters"
                      :key="meter.uuid"
                      :value="meter.uuid"
                    >
                      {{ meter.name }}
                    </option>
                  </select>
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button
              type="button"
              class="btn btn-white"
              @click="cancel"
            >
              {{ t('SETTING.CANCEL') }}
            </button>
            <button
              v-write
              type="button"
              class="btn btn-primary"
              :disabled="!canSave"
              @click="ok"
            >
              {{ t('SETTING.SAVE') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';

const props = defineProps({
  operation: { type: String, required: true },
  link: { type: Object, default: null },
  nodes: { type: Array, default: () => [] },
  mergedmeters: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const model = reactive({
  id: props.link ? props.link.id : undefined,
  source_node_id: props.link && props.link.source_node ? props.link.source_node.id : null,
  target_node_id: props.link && props.link.target_node ? props.link.target_node.id : null,
  meter_uuid: props.link && props.link.meter ? props.link.meter.uuid : null
});

const dirty = reactive({
  source: false,
  target: false
});

// Legacy: save is disabled while the form is invalid OR source === target.
const canSave = computed(
  () =>
    model.source_node_id !== null &&
    model.target_node_id !== null &&
    model.meter_uuid !== null &&
    model.source_node_id !== model.target_node_id
);

function findNode(id) {
  return props.nodes.find((node) => node.id === id) || null;
}

function findMeter(uuid) {
  return props.mergedmeters.find((meter) => meter.uuid === uuid) || null;
}

function ok() {
  const payload = {
    source_node_id: model.source_node_id,
    target_node_id: model.target_node_id,
    meter_uuid: model.meter_uuid,
    source_node: findNode(model.source_node_id),
    target_node: findNode(model.target_node_id),
    meter: findMeter(model.meter_uuid)
  };
  if (model.id !== null && model.id !== undefined) {
    payload.id = model.id;
  }
  emit('save', payload);
}

function cancel() {
  emit('cancel');
}

function onKeydown(event) {
  if (event.key === 'Escape') cancel();
}

onMounted(() => {
  document.addEventListener('keydown', onKeydown);
  document.body.classList.add('modal-open');
});

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown);
  document.body.classList.remove('modal-open');
});
</script>

<style scoped>
.myems-modal {
  background-color: rgba(0, 0, 0, 0.5);
  overflow-x: hidden;
  overflow-y: auto;
}
</style>
