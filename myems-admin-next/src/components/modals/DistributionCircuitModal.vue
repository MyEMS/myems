<template>
  <!-- Add/edit dialog for one distribution circuit, a port of
       views/settings/distributionsystem/distributioncircuit.model.html
       + ModalAdd/EditDistributionCircuitCtrl.
       All seven fields are required by the legacy form, so SAVE stays disabled
       until every one of them has a value. The parent tab attaches
       distribution_system_id before calling the service. -->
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
              {{ t(operation === 'add' ? 'DISTRIBUTION_SYSTEM.ADD_DISTRIBUTION_CIRCUIT' : 'DISTRIBUTION_SYSTEM.EDIT_DISTRIBUTION_CIRCUIT') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_DIALOG_DESCRIPTION')"
              :more-text="t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              novalidate
              @submit.prevent
            >
              <!-- name -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_NAME_PLACEHOLDER_EXAMPLE')"
                    @blur="dirty.name = true"
                  >
                  <div
                    v-if="dirty.name && !model.name"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('DISTRIBUTION_SYSTEM.INPUT_DISTRIBUTION_CIRCUIT_NAME') }}</small>
                  </div>
                </div>
              </div>
              <!-- distribution room -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_DISTRIBUTION_ROOM') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.distribution_room"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_DISTRIBUTION_ROOM_PLACEHOLDER_EXAMPLE')"
                    @blur="dirty.distribution_room = true"
                  >
                  <div
                    v-if="dirty.distribution_room && !model.distribution_room"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('DISTRIBUTION_SYSTEM.INPUT_DISTRIBUTION_CIRCUIT_DISTRIBUTION_ROOM') }}</small>
                  </div>
                </div>
              </div>
              <!-- switchgear -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_SWITCHGEAR') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.switchgear"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_SWITCHGEAR_PLACEHOLDER_EXAMPLE')"
                    @blur="dirty.switchgear = true"
                  >
                  <div
                    v-if="dirty.switchgear && !model.switchgear"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('DISTRIBUTION_SYSTEM.INPUT_DISTRIBUTION_CIRCUIT_SWITCHGEAR') }}</small>
                  </div>
                </div>
              </div>
              <!-- peak load -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_PEAK_LOAD') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.peak_load"
                    type="number"
                    class="form-control"
                    required
                    :placeholder="t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_PEAK_LOAD_PLACEHOLDER')"
                    @blur="dirty.peak_load = true"
                  >
                  <div
                    v-if="dirty.peak_load && model.peak_load === ''"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('DISTRIBUTION_SYSTEM.INPUT_DISTRIBUTION_CIRCUIT_PEAK_LOAD') }}</small>
                  </div>
                </div>
              </div>
              <!-- peak current -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_PEAK_CURRENT') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.peak_current"
                    type="number"
                    class="form-control"
                    required
                    :placeholder="t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_PEAK_CURRENT_PLACEHOLDER')"
                    @blur="dirty.peak_current = true"
                  >
                  <div
                    v-if="dirty.peak_current && model.peak_current === ''"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('DISTRIBUTION_SYSTEM.INPUT_DISTRIBUTION_CIRCUIT_PEAK_CURRENT') }}</small>
                  </div>
                </div>
              </div>
              <!-- customers -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_CUSTOMERS') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.customers"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_CUSTOMERS_PLACEHOLDER_EXAMPLE')"
                  >
                </div>
              </div>
              <!-- meters -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_METERS') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.meters"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('DISTRIBUTION_SYSTEM.DISTRIBUTION_CIRCUIT_METERS_PLACEHOLDER_EXAMPLE')"
                  >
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
  circuit: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

function initial(field) {
  if (props.circuit && props.circuit[field] !== null && props.circuit[field] !== undefined) {
    return props.circuit[field];
  }
  return '';
}

const model = reactive({
  id: props.circuit ? props.circuit.id : undefined,
  name: initial('name'),
  distribution_room: initial('distribution_room'),
  switchgear: initial('switchgear'),
  peak_load: initial('peak_load'),
  peak_current: initial('peak_current'),
  customers: initial('customers'),
  meters: initial('meters')
});

const dirty = reactive({
  name: false,
  distribution_room: false,
  switchgear: false,
  peak_load: false,
  peak_current: false
});

const canSave = computed(
  () =>
    Boolean(model.name) &&
    Boolean(model.distribution_room) &&
    Boolean(model.switchgear) &&
    model.peak_load !== '' &&
    model.peak_current !== '' &&
    Boolean(model.customers) &&
    Boolean(model.meters)
);

function ok() {
  const payload = {
    name: model.name,
    distribution_room: model.distribution_room,
    switchgear: model.switchgear,
    peak_load: model.peak_load,
    peak_current: model.peak_current,
    customers: model.customers,
    meters: model.meters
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
