<template>
  <!-- Add/edit dialog for one wind farm, a port of
       views/settings/windfarm/windfarm.model.html + ModalAdd/EditWindFarmCtrl.
       Rows carry contact / cost_center / svg objects from the collection API;
       the selects bind to the nested id and the parent maps *_id on submit
       (legacy add/edit handlers). The legacy qrcode block (angular-qrcode) is
       not migrated, matching the other modals (zero new npm dependencies);
       the API returns qrcode = 'windfarm:' + uuid. The legacy rated_power
       hints reuse METER keys (INPUT_HOURLY_LOW_LIMIT / INVALID_INPUT_HINT),
       kept verbatim. Save is disabled while any required field is empty
       (legacy form_windfarm.$invalid). -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_WIND_FARM' : 'SETTING.EDIT_WIND_FARM') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <form
              class="form-horizontal"
              @submit.prevent
            >
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('SETTING.NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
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
                <label class="col-sm-2 control-label">
                  {{ t('WIND_FARM.ADDRESS') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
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
                    <small class="text-danger">{{ t('WIND_FARM.INPUT_ADDRESS') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">{{ t('WIND_FARM.GET_COORDINATE') }}</label>
                <div class="col-sm-10">
                  <a
                    class="btn btn-primary btn-rounded btn-outline"
                    href="https://docs.mapbox.com/playground/geocoding-v6/"
                    target="_blank"
                  >Mapbox</a>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('WIND_FARM.LONGITUDE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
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
                    <small
                      v-if="isEmpty(model.longitude)"
                      class="text-danger"
                    >{{ t('WIND_FARM.INPUT_LONGITUDE') }}</small>
                    <small
                      v-else
                      class="text-danger"
                    >{{ t('SETTING.INVALID_FORMAT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('WIND_FARM.LATITUDE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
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
                    <small
                      v-if="isEmpty(model.latitude)"
                      class="text-danger"
                    >{{ t('WIND_FARM.INPUT_LATITUDE') }}</small>
                    <small
                      v-else
                      class="text-danger"
                    >{{ t('SETTING.INVALID_FORMAT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('WIND_FARM.RATED_POWER') }}(kW)<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.rated_power"
                    type="number"
                    class="form-control"
                    @blur="touched.rated_power = true"
                  >
                  <div
                    v-if="touched.rated_power && !ratedPowerValid"
                    class="m-t-xs"
                  >
                    <small
                      v-if="isEmpty(model.rated_power)"
                      class="text-danger"
                    >{{ t('METER.INPUT_HOURLY_LOW_LIMIT') }}</small>
                    <small
                      v-else
                      class="text-danger"
                    >{{ t('METER.INVALID_INPUT_HINT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('SETTING.CONTACT') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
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
                <label class="col-sm-2 control-label">
                  {{ t('SETTING.COSTCENTER') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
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
                <label class="col-sm-2 control-label">
                  {{ t('WIND_FARM.SVG') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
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
                <label class="col-sm-2 control-label">
                  {{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-10">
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
  windfarm: { type: Object, default: null },
  contacts: { type: Array, default: () => [] },
  costcenters: { type: Array, default: () => [] },
  svgs: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Legacy ModalAddWindFarmCtrl starts from an empty scope; edit copies the row.
// Objects the API may return as null get a safe fallback so the nested
// v-model paths stay writable.
const model = reactive(
  props.windfarm
    ? {
        ...props.windfarm,
        contact: { ...(props.windfarm.contact || {}) },
        cost_center: { ...(props.windfarm.cost_center || {}) },
        svg: { ...(props.windfarm.svg || {}) }
      }
    : {
        name: '',
        address: '',
        latitude: '',
        longitude: '',
        rated_power: '',
        contact: { id: '' },
        cost_center: { id: '' },
        svg: { id: '' },
        description: ''
      }
);

const touched = reactive({
  name: false,
  address: false,
  longitude: false,
  latitude: false,
  rated_power: false
});

function isEmpty(value) {
  return value === '' || value === null || value === undefined;
}

function isNumber(value) {
  return !isEmpty(value) && !Number.isNaN(Number(value));
}

// Legacy input had min="0" max="999999"; out-of-range / non-numeric values
// show METER.INVALID_INPUT_HINT while an empty value shows the required hint.
const ratedPowerValid = computed(
  () => isNumber(model.rated_power) && Number(model.rated_power) >= 0 && Number(model.rated_power) <= 999999
);

// Legacy form_windfarm.$invalid: every required control must be filled and
// the number inputs must parse.
const canSave = computed(
  () =>
    Boolean(model.name) &&
    Boolean(model.address) &&
    isNumber(model.longitude) &&
    isNumber(model.latitude) &&
    ratedPowerValid.value &&
    Boolean(model.contact.id) &&
    Boolean(model.cost_center.id) &&
    Boolean(model.svg.id)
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
