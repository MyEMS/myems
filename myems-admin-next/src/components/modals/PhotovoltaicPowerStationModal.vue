<template>
  <!-- Add/edit dialog for one photovoltaic power station, a port of
       views/settings/photovoltaicpowerstation/photovoltaicpowerstation.model.html
       + ModalAdd/EditPhotovoltaicPowerStationCtrl. Rows use col-sm-2/10 (unlike
       the 3/9 of most modules). contact / cost_center / svg arrive as nested
       objects from the collection API; the selects bind to the nested id and
       the parent maps *_id on submit (legacy add/edit handlers). add only
       seeds is_cost_data_displayed = false; the legacy qrcode block
       (angular-qrcode, ng-show on the row's qrcode value) is not migrated,
       matching the other modals; the API returns
       qrcode = 'photovoltaicpowerstation:' + uuid.
       NOTE the legacy rated_capacity error reuses
       ENERGY_STORAGE_POWER_STATION.INPUT_CAPACITY (cross-namespace copy-paste,
       kept verbatim). The longitude input's form name attribute is a typo in
       the legacy markup (photovoltaicpowerstationlatitude); Vue validates per
       field so the typo is not ported. -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_PHOTOVOLTAIC_POWER_STATION' : 'SETTING.EDIT_PHOTOVOLTAIC_POWER_STATION') }}(ID:{{ model.id }})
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
                    v-if="touched.name && !isFilled(model.name)"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_NAME') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('PHOTOVOLTAIC_POWER_STATION.STATION_CODE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.station_code"
                    type="text"
                    class="form-control"
                    @blur="touched.station_code = true"
                  >
                  <div
                    v-if="touched.station_code && !isFilled(model.station_code)"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('PHOTOVOLTAIC_POWER_STATION.INPUT_STATION_CODE') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('PHOTOVOLTAIC_POWER_STATION.ADDRESS') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.address"
                    type="text"
                    class="form-control"
                    @blur="touched.address = true"
                  >
                  <div
                    v-if="touched.address && !isFilled(model.address)"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('PHOTOVOLTAIC_POWER_STATION.INPUT_ADDRESS') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">{{ t('PHOTOVOLTAIC_POWER_STATION.GET_COORDINATE') }}</label>
                <div class="col-sm-10">
                  <a
                    class="btn btn-primary btn-rounded btn-outline"
                    href="https://docs.mapbox.com/playground/geocoding-v6/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >Mapbox</a>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('PHOTOVOLTAIC_POWER_STATION.LONGITUDE') }}<span class="text-danger">*</span>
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
                    >{{ t('PHOTOVOLTAIC_POWER_STATION.INPUT_LONGITUDE') }}</small>
                    <small
                      v-else
                      class="text-danger"
                    >{{ t('SETTING.INVALID_FORMAT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('PHOTOVOLTAIC_POWER_STATION.LATITUDE') }}<span class="text-danger">*</span>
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
                    >{{ t('PHOTOVOLTAIC_POWER_STATION.INPUT_LATITUDE') }}</small>
                    <small
                      v-else
                      class="text-danger"
                    >{{ t('SETTING.INVALID_FORMAT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('PHOTOVOLTAIC_POWER_STATION.RATED_CAPACITY') }}(kWh)<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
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
                    <!-- legacy reuses the energy storage key for the empty hint -->
                    <small
                      v-if="isEmpty(model.rated_capacity)"
                      class="text-danger"
                    >{{ t('ENERGY_STORAGE_POWER_STATION.INPUT_CAPACITY') }}</small>
                    <small
                      v-else
                      class="text-danger"
                    >{{ t('SETTING.INVALID_FORMAT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('PHOTOVOLTAIC_POWER_STATION.RATED_POWER') }}(kWp)<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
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
                    <small
                      v-if="isEmpty(model.rated_power)"
                      class="text-danger"
                    >{{ t('PHOTOVOLTAIC_POWER_STATION.INPUT_RATED_POWER') }}</small>
                    <small
                      v-else
                      class="text-danger"
                    >{{ t('SETTING.INVALID_FORMAT') }}</small>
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
                  <div
                    v-if="touched.contact && !model.contact.id"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.SELECT_CONTACT') }}</small>
                  </div>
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
                  {{ t('PHOTOVOLTAIC_POWER_STATION.SVG') }}<span class="text-danger">*</span>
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
                <label class="col-sm-2 control-label">{{ t('PHOTOVOLTAIC_POWER_STATION.IS_COST_DATA_DISPLAYED') }}</label>
                <div class="col-sm-10">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_photovoltaicpowerstation_iscostdatadisplayed"
                      v-model="model.is_cost_data_displayed"
                      type="checkbox"
                    >
                    <label for="chk_photovoltaicpowerstation_iscostdatadisplayed">{{ t('PHOTOVOLTAIC_POWER_STATION.IS_COST_DATA_DISPLAYED') }}</label>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('PHOTOVOLTAIC_POWER_STATION.PHASE_OF_LIFECYCLE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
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
                    <option value="1use">
                      {{ t('PHOTOVOLTAIC_POWER_STATION.PHASE_1USE') }}
                    </option>
                    <option value="2commissioning">
                      {{ t('PHOTOVOLTAIC_POWER_STATION.PHASE_2COMMISSIONING') }}
                    </option>
                    <option value="3installation">
                      {{ t('PHOTOVOLTAIC_POWER_STATION.PHASE_3INSTALLATION') }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">{{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})</label>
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
  photovoltaicpowerstation: { type: Object, default: null }, // row for edit
  contacts: { type: Array, default: () => [] },
  costcenters: { type: Array, default: () => [] },
  svgs: { type: Array, default: () => [] } // Quickmode svg list
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Legacy add seeds only {is_cost_data_displayed: false}; Angular auto-creates
// the nested contact / cost_center / svg paths on typing, so the port seeds
// them as {id: ''} (edit copies the row's embedded objects).
function seedModel() {
  const model = props.photovoltaicpowerstation
    ? { ...props.photovoltaicpowerstation }
    : { is_cost_data_displayed: false };
  for (const key of ['contact', 'cost_center', 'svg']) {
    model[key] = { ...(model[key] || {}), id: model[key]?.id ?? '' };
  }
  for (const key of ['name', 'station_code', 'address', 'longitude', 'latitude', 'rated_capacity', 'rated_power', 'phase_of_lifecycle', 'description']) {
    if (model[key] === undefined || model[key] === null) model[key] = '';
  }
  return model;
}

const model = reactive(seedModel());

const touched = reactive({});

function isFilled(value) {
  return value !== '' && value !== null && value !== undefined;
}

function isEmpty(value) {
  return !isFilled(value);
}

function isNumber(value) {
  return isFilled(value) && !Number.isNaN(Number(value));
}

// Legacy form_photovoltaicpowerstation.$invalid: name / station_code / address
// required, the four numeric inputs type=number required, contact /
// cost_center / svg / phase_of_lifecycle selects required.
const canSave = computed(() =>
  isFilled(model.name) &&
  isFilled(model.station_code) &&
  isFilled(model.address) &&
  isNumber(model.longitude) &&
  isNumber(model.latitude) &&
  isNumber(model.rated_capacity) &&
  isNumber(model.rated_power) &&
  Boolean(model.contact.id) &&
  Boolean(model.cost_center.id) &&
  Boolean(model.svg.id) &&
  isFilled(model.phase_of_lifecycle)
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
