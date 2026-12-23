<template>
  <!-- Add/edit dialog for one energy storage power station, a port of
       views/settings/energystoragepowerstation/energystoragepowerstation.model.html
       + ModalAdd/EditEnergyStoragePowerStationCtrl. All rows carry the nested
       contact / cost_center / svg / svg2..svg5 / longitude_point / latitude_point
       objects from the collection API; the selects bind to the nested id and the
       parent maps *_id on submit (legacy add/edit handlers). The longitude /
       latitude data points and svg2..svg5 are optional (allow-clear) while name,
       address, longitude, latitude, rated capacity / power, contact, cost center,
       svg, phase of lifecycle and commissioning date are required (legacy
       form_energystoragepowerstation.$invalid disables save otherwise).
       commissioning_date uses a native HTML5 date input (value is already
       YYYY-MM-DD, the format the API expects) - no new npm dependency.
       NOTE: the legacy qrcode block (angular-qrcode, ng-show on the row's
       qrcode value) is not migrated, matching the other modals; the API returns
       qrcode = 'energystoragepowerstation:' + uuid. -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_ENERGY_STORAGE_POWER_STATION' : 'SETTING.EDIT_ENERGY_STORAGE_POWER_STATION') }}(ID:{{ model.id }})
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
                  {{ t('ENERGY_STORAGE_POWER_STATION.ADDRESS') }}<span class="text-danger">*</span>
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
                    <small class="text-danger">{{ t('ENERGY_STORAGE_POWER_STATION.INPUT_ADDRESS') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('ENERGY_STORAGE_POWER_STATION.GET_COORDINATE') }}</label>
                <div class="col-sm-9">
                  <a
                    class="btn btn-primary btn-rounded btn-outline"
                    href="https://docs.mapbox.com/playground/geocoding-v6/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >Mapbox</a>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('ENERGY_STORAGE_POWER_STATION.LONGITUDE') }}<span class="text-danger">*</span>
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
                    <small
                      v-if="isEmpty(model.longitude)"
                      class="text-danger"
                    >{{ t('ENERGY_STORAGE_POWER_STATION.INPUT_LONGITUDE') }}</small>
                    <small
                      v-else
                      class="text-danger"
                    >{{ t('SETTING.INVALID_FORMAT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('ENERGY_STORAGE_POWER_STATION.LATITUDE') }}<span class="text-danger">*</span>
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
                    <small
                      v-if="isEmpty(model.latitude)"
                      class="text-danger"
                    >{{ t('ENERGY_STORAGE_POWER_STATION.INPUT_LATITUDE') }}</small>
                    <small
                      v-else
                      class="text-danger"
                    >{{ t('SETTING.INVALID_FORMAT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('ENERGY_STORAGE_POWER_STATION.LONGITUDE_POINT') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
                  <select
                    v-model="model.longitude_point.id"
                    class="form-control"
                  >
                    <option value="">
                      {{ t('COMMON.PLACEHOLDER') }}
                    </option>
                    <option
                      v-for="point in points"
                      :key="point.id"
                      :value="point.id"
                    >
                      {{ point.name }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('ENERGY_STORAGE_POWER_STATION.LATITUDE_POINT') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
                  <select
                    v-model="model.latitude_point.id"
                    class="form-control"
                  >
                    <option value="">
                      {{ t('COMMON.PLACEHOLDER') }}
                    </option>
                    <option
                      v-for="point in points"
                      :key="point.id"
                      :value="point.id"
                    >
                      {{ point.name }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('ENERGY_STORAGE_POWER_STATION.RATED_CAPACITY') }}(kWh)<span class="text-danger">*</span>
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
                <label class="col-sm-3 control-label">
                  {{ t('ENERGY_STORAGE_POWER_STATION.RATED_POWER') }}(kW)<span class="text-danger">*</span>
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
                    <small
                      v-if="isEmpty(model.rated_power)"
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
                  <div
                    v-if="touched.contact && !model.contact.id"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.SELECT_CONTACT') }}</small>
                  </div>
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
              <!-- svg2..svg5 are the optional, clearable repeats of the svg
                   select (labelled "SVG2 (Optional)" ... "SVG5 (Optional)"). -->
              <div
                v-for="n in optionalSvgSlots"
                :key="n.key"
                class="form-group"
              >
                <label class="col-sm-3 control-label">
                  {{ t('COMMON.SVG') }}{{ n.suffix }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
                  <select
                    v-model="model[n.key].id"
                    class="form-control"
                  >
                    <option value="">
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
                <label class="col-sm-3 control-label">{{ t('ENERGY_STORAGE_POWER_STATION.IS_COST_DATA_DISPLAYED') }}</label>
                <div class="col-sm-9">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_energystoragepowerstation_iscostdatadisplayed"
                      v-model="model.is_cost_data_displayed"
                      type="checkbox"
                    >
                    <label for="chk_energystoragepowerstation_iscostdatadisplayed">{{ t('ENERGY_STORAGE_POWER_STATION.IS_COST_DATA_DISPLAYED') }}</label>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('ENERGY_STORAGE_POWER_STATION.PHASE_OF_LIFECYCLE') }}<span class="text-danger">*</span>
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
                  {{ t('ENERGY_STORAGE_POWER_STATION.COMMISSIONING_DATE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-5">
                  <input
                    v-model="model.commissioning_date"
                    type="date"
                    class="form-control date-picker"
                    :placeholder="t('SETTING.SELECT_DATE')"
                  >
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
  energystoragepowerstation: { type: Object, default: null },
  contacts: { type: Array, default: () => [] },
  costcenters: { type: Array, default: () => [] },
  points: { type: Array, default: () => [] },
  svgs: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// svg2..svg5 repeat rows (labelled SVG2..SVG5, optional). The model keys they
// drive are svg2..svg5, each an {id} object.
const optionalSvgSlots = [
  { key: 'svg2', suffix: '2' },
  { key: 'svg3', suffix: '3' },
  { key: 'svg4', suffix: '4' },
  { key: 'svg5', suffix: '5' }
];

// Legacy ModalAdd/EditEnergyStoragePowerStationCtrl seeds {is_cost_data_displayed:
// false, commissioning_date: today (YYYY-MM-DD)} for add; edit copies the row.
// Every nested object the API may return as null (contact, cost_center, svg,
// svg2..svg5, longitude_point, latitude_point) gets a safe {id: ''} fallback so
// the nested v-model paths stay writable.
function seedDate() {
  return new Date().toISOString().slice(0, 10);
}

function nestedObject(source) {
  return { ...(source || {}), id: source && source.id != null ? source.id : '' };
}

const model = reactive(
  props.energystoragepowerstation
    ? {
        ...props.energystoragepowerstation,
        contact: nestedObject(props.energystoragepowerstation.contact),
        cost_center: nestedObject(props.energystoragepowerstation.cost_center),
        svg: nestedObject(props.energystoragepowerstation.svg),
        svg2: nestedObject(props.energystoragepowerstation.svg2),
        svg3: nestedObject(props.energystoragepowerstation.svg3),
        svg4: nestedObject(props.energystoragepowerstation.svg4),
        svg5: nestedObject(props.energystoragepowerstation.svg5),
        longitude_point: nestedObject(props.energystoragepowerstation.longitude_point),
        latitude_point: nestedObject(props.energystoragepowerstation.latitude_point)
      }
    : {
        name: '',
        address: '',
        longitude: '',
        latitude: '',
        rated_capacity: '',
        rated_power: '',
        contact: { id: '' },
        cost_center: { id: '' },
        svg: { id: '' },
        svg2: { id: '' },
        svg3: { id: '' },
        svg4: { id: '' },
        svg5: { id: '' },
        longitude_point: { id: '' },
        latitude_point: { id: '' },
        is_cost_data_displayed: false,
        phase_of_lifecycle: '',
        commissioning_date: seedDate(),
        description: ''
      }
);

// Legacy ModalAdd/EditEnergyStoragePowerStationCtrl derives the choices from
// $translate (energystoragepowerstation.controller.js getAllPhaseOfLifecycles).
const phaseoflifecycles = computed(() => [
  { code: '1use', name: t('ENERGY_STORAGE_POWER_STATION.PHASE_1USE') },
  { code: '2commissioning', name: t('ENERGY_STORAGE_POWER_STATION.PHASE_2COMMISSIONING') },
  { code: '3installation', name: t('ENERGY_STORAGE_POWER_STATION.PHASE_3INSTALLATION') }
]);

const touched = reactive({
  name: false,
  address: false,
  longitude: false,
  latitude: false,
  rated_capacity: false,
  rated_power: false,
  contact: false
});

function isEmpty(value) {
  return value === '' || value === null || value === undefined;
}

function isNumber(value) {
  return !isEmpty(value) && !Number.isNaN(Number(value));
}

// Legacy form_energystoragepowerstation.$invalid: name, address, longitude,
// latitude, rated_capacity, rated_power, contact, cost_center, svg, phase of
// lifecycle and commissioning date are all required; the number inputs must
// parse. The optional data points and svg2..svg5 are excluded.
const canSave = computed(
  () =>
    Boolean(model.name) &&
    Boolean(model.address) &&
    isNumber(model.longitude) &&
    isNumber(model.latitude) &&
    isNumber(model.rated_capacity) &&
    isNumber(model.rated_power) &&
    Boolean(model.contact.id) &&
    Boolean(model.cost_center.id) &&
    Boolean(model.svg.id) &&
    Boolean(model.phase_of_lifecycle) &&
    Boolean(model.commissioning_date)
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
