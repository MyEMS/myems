<template>
  <!-- Add/edit dialog for one microgrid, a port of
       views/settings/microgrid/microgrid.model.html + ModalAdd/EditMicrogridCtrl.
       All rows carry contact / cost_center / svg objects from the collection
       API; the selects bind to the nested id and the parent maps *_id on
       submit (legacy add/edit handlers). The phase-of-lifecycle choices are
       hardcoded in the legacy controller (1use / 2commissioning / 3installation).
       NOTE: the legacy qrcode block (angular-qrcode) is not migrated, matching
       the other modals (zero new npm dependencies); the API returns
       qrcode = 'microgrid:' + uuid. Save is disabled while any required field
       is empty (legacy form_microgrid.$invalid). -->
  <div
    class="modal myems-modal"
    tabindex="-1"
    role="dialog"
    style="display: block"
    @click.self="cancel"
  >
    <div class="modal-dialog modal-lg">
      <div class="modal-content">
        <div class="inmodal">
          <div class="modal-header">
            <h4 class="modal-title">
              {{ t(operation === 'add' ? 'SETTING.ADD_MICROGRID' : 'SETTING.EDIT_MICROGRID') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <form
              class="form-horizontal"
              @submit.prevent
            >
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    @blur="touched.name = true"
                  >
                  <div
                    v-if="touched.name && !model.name"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_NAME') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('MICROGRID.ADDRESS') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.address"
                    type="text"
                    class="form-control"
                    @blur="touched.address = true"
                  >
                  <div
                    v-if="touched.address && !model.address"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('MICROGRID.INPUT_ADDRESS') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('MICROGRID.POSTAL_CODE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.postal_code"
                    type="text"
                    class="form-control"
                    @blur="touched.postal_code = true"
                  >
                  <div
                    v-if="touched.postal_code && !model.postal_code"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('MICROGRID.INPUT_POSTAL_CODE') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('MICROGRID.GET_COORDINATE') }}</label>
                <div class="col-sm-9">
                  <a
                    class="btn btn-primary btn-rounded btn-outline"
                    href="https://docs.mapbox.com/playground/geocoding-v6/"
                    target="_blank"
                  >Mapbox</a>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('MICROGRID.LONGITUDE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.longitude"
                    type="number"
                    class="form-control"
                    @blur="touched.longitude = true"
                  >
                  <div
                    v-if="touched.longitude && !isNumber(model.longitude)"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('MICROGRID.INPUT_LONGITUDE') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('MICROGRID.LATITUDE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.latitude"
                    type="number"
                    class="form-control"
                    @blur="touched.latitude = true"
                  >
                  <div
                    v-if="touched.latitude && !isNumber(model.latitude)"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('MICROGRID.INPUT_LATITUDE') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('MICROGRID.RATED_CAPACITY') }}(kWh)<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.rated_capacity"
                    type="number"
                    class="form-control"
                    @blur="touched.rated_capacity = true"
                  >
                  <div
                    v-if="touched.rated_capacity && !isNumber(model.rated_capacity)"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('MICROGRID.INPUT_CAPACITY') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('MICROGRID.RATED_POWER') }}(kW)<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.rated_power"
                    type="number"
                    class="form-control"
                    @blur="touched.rated_power = true"
                  >
                  <div
                    v-if="touched.rated_power && !isNumber(model.rated_power)"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('MICROGRID.INPUT_CAPACITY') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.CONTACT') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <select
                    v-model="model.contact.id"
                    class="form-control"
                  >
                    <option
                      value=""
                      disabled
                      hidden
                    >
                      {{ t('COMMON.PLACEHOLDER') }}
                    </option>
                    <option
                      v-for="contact in contacts"
                      :key="contact.id"
                      :value="contact.id"
                    >
                      {{ contact.name }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.COSTCENTER') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <select
                    v-model="model.cost_center.id"
                    class="form-control"
                  >
                    <option
                      value=""
                      disabled
                      hidden
                    >
                      {{ t('COMMON.PLACEHOLDER') }}
                    </option>
                    <option
                      v-for="costcenter in costcenters"
                      :key="costcenter.id"
                      :value="costcenter.id"
                    >
                      {{ costcenter.name }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('MICROGRID.SERIAL_NUMBER') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.serial_number"
                    type="text"
                    class="form-control"
                    @blur="touched.serial_number = true"
                  >
                  <div
                    v-if="touched.serial_number && !model.serial_number"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('MICROGRID.INPUT_SERIAL_NUMBER') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('COMMON.SVG') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <select
                    v-model="model.svg.id"
                    class="form-control"
                  >
                    <option
                      value=""
                      disabled
                      hidden
                    >
                      {{ t('COMMON.PLACEHOLDER') }}
                    </option>
                    <option
                      v-for="svg in svgs"
                      :key="svg.id"
                      :value="svg.id"
                    >
                      {{ svg.name }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('MICROGRID.IS_COST_DATA_DISPLAYED') }}</label>
                <div class="col-sm-9">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_microgrid_iscostdatadisplayed"
                      v-model="model.is_cost_data_displayed"
                      type="checkbox"
                    >
                    <label for="chk_microgrid_iscostdatadisplayed">{{ t('MICROGRID.IS_COST_DATA_DISPLAYED') }}</label>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('MICROGRID.PHASE_OF_LIFECYCLE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <select
                    v-model="model.phase_of_lifecycle"
                    class="form-control"
                  >
                    <option
                      value=""
                      disabled
                      hidden
                    >
                      {{ t('COMMON.PLACEHOLDER') }}
                    </option>
                    <option
                      v-for="phase in phaseoflifecycles"
                      :key="phase.code"
                      :value="phase.code"
                    >
                      {{ phase.name }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.description"
                    type="text"
                    class="form-control"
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

const props = defineProps({
  operation: { type: String, required: true }, // 'add' | 'edit'
  microgrid: { type: Object, default: null },
  contacts: { type: Array, default: () => [] },
  costcenters: { type: Array, default: () => [] },
  svgs: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Legacy ModalAddMicrogridCtrl seeds {is_cost_data_displayed: false}; edit
// copies the row. Objects the API may return as null get a safe fallback so
// the nested v-model paths stay writable.
const model = reactive(
  props.microgrid
    ? {
        ...props.microgrid,
        contact: { ...(props.microgrid.contact || {}) },
        cost_center: { ...(props.microgrid.cost_center || {}) },
        svg: { ...(props.microgrid.svg || {}) }
      }
    : {
        name: '',
        address: '',
        postal_code: '',
        latitude: '',
        longitude: '',
        rated_capacity: '',
        rated_power: '',
        contact: { id: '' },
        cost_center: { id: '' },
        svg: { id: '' },
        is_cost_data_displayed: false,
        phase_of_lifecycle: '',
        description: ''
      }
);

// Legacy ModalAdd/EditMicrogridCtrl derives the choices from $translate
// (microgrid.controller.js getAllPhaseOfLifecycles).
const phaseoflifecycles = computed(() => [
  { code: '1use', name: t('MICROGRID.PHASE_1USE') },
  { code: '2commissioning', name: t('MICROGRID.PHASE_2COMMISSIONING') },
  { code: '3installation', name: t('MICROGRID.PHASE_3INSTALLATION') }
]);

const touched = reactive({
  name: false,
  address: false,
  postal_code: false,
  longitude: false,
  latitude: false,
  rated_capacity: false,
  rated_power: false,
  serial_number: false
});

function isNumber(value) {
  return value !== '' && value !== null && value !== undefined && !Number.isNaN(Number(value));
}

// Legacy form_microgrid.$invalid: every required control must be filled and
// the number inputs must parse.
const canSave = computed(
  () =>
    Boolean(model.name) &&
    Boolean(model.address) &&
    Boolean(model.postal_code) &&
    isNumber(model.longitude) &&
    isNumber(model.latitude) &&
    isNumber(model.rated_capacity) &&
    isNumber(model.rated_power) &&
    Boolean(model.contact.id) &&
    Boolean(model.cost_center.id) &&
    Boolean(model.serial_number) &&
    Boolean(model.svg.id) &&
    Boolean(model.phase_of_lifecycle)
);

function ok() {
  emit('save', { ...model });
}

function cancel() {
  emit('cancel');
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    cancel();
  }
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
  background: rgba(0, 0, 0, 0.5);
  overflow-x: hidden;
  overflow-y: auto;
}
</style>
