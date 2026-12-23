<template>
  <!-- Add/edit dialog for one store, a port of
       views/settings/store/store.model.html + ModalAdd/EditStoreCtrl.
       Required: name, area, address, longitude, latitude, store_type, contact, cost_center.
       Checkboxes: is_input_counted(false), is_enabled(true).
       Get Coordinate links to external Mapbox playground.
       NOTE: the legacy qrcode block (angular-qrcode) is not migrated. -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_STORE' : 'SETTING.EDIT_STORE') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.STORE_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.STORE_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              novalidate
              @submit.prevent
            >
              <!-- name -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('SETTING.NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_STORE_NAME_PLACEHOLDER')"
                    @blur="dirty.name = true"
                  >
                  <div
                    v-if="dirty.name && !model.name"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_NAME') }}</small>
                  </div>
                </div>
              </div>
              <!-- area -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('SETTING.AREA') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.area"
                    type="number"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_AREA')"
                    @blur="dirty.area = true"
                  >
                  <div
                    v-if="dirty.area && areaNum === null"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INVALID_FORMAT') }}</small>
                  </div>
                </div>
              </div>
              <!-- address -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('STORE.ADDRESS') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.address"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('STORE.INPUT_ADDRESS')"
                    @blur="dirty.address = true"
                  >
                  <div
                    v-if="dirty.address && !model.address"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('STORE.INPUT_ADDRESS') }}</small>
                  </div>
                </div>
              </div>
              <!-- get coordinate -->
              <div class="form-group">
                <label class="col-sm-2 control-label">{{ t('STORE.GET_COORDINATE') }}</label>
                <div class="col-sm-10">
                  <a
                    class="btn btn-primary btn-rounded btn-outline"
                    href="https://docs.mapbox.com/playground/geocoding-v6/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >Mapbox</a>
                </div>
              </div>
              <!-- longitude -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('STORE.LONGITUDE') }}(°)<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.longitude"
                    type="number"
                    step="any"
                    class="form-control"
                    required
                    :placeholder="t('STORE.INPUT_LONGITUDE')"
                    @blur="dirty.longitude = true"
                  >
                  <div
                    v-if="dirty.longitude && longitudeNum === null"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INVALID_FORMAT') }}</small>
                  </div>
                  <div class="m-t-xs">
                    <small class="text-muted">{{ t('STORE.LONGITUDE_HINT') }}</small>
                  </div>
                </div>
              </div>
              <!-- latitude -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('STORE.LATITUDE') }}(°)<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.latitude"
                    type="number"
                    step="any"
                    class="form-control"
                    required
                    :placeholder="t('STORE.INPUT_LATITUDE')"
                    @blur="dirty.latitude = true"
                  >
                  <div
                    v-if="dirty.latitude && latitudeNum === null"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INVALID_FORMAT') }}</small>
                  </div>
                  <div class="m-t-xs">
                    <small class="text-muted">{{ t('STORE.LATITUDE_HINT') }}</small>
                  </div>
                </div>
              </div>
              <!-- store_type -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('STORE.TYPE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <select
                    v-model.number="model.store_type_id"
                    class="form-control"
                    required
                  >
                    <option
                      :value="null"
                      disabled
                    >
                      {{ t('SETTING.SELECT_STORE_TYPE') }}
                    </option>
                    <option
                      v-for="st in storeTypes"
                      :key="st.id"
                      :value="st.id"
                    >
                      {{ st.name }}
                    </option>
                  </select>
                </div>
              </div>
              <!-- contact -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('SETTING.CONTACT') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <select
                    v-model.number="model.contact_id"
                    class="form-control"
                    required
                  >
                    <option
                      :value="null"
                      disabled
                    >
                      {{ t('SETTING.SELECT_CONTACT') }}
                    </option>
                    <option
                      v-for="c in contacts"
                      :key="c.id"
                      :value="c.id"
                    >
                      {{ c.name }}
                    </option>
                  </select>
                </div>
              </div>
              <!-- is_input_counted -->
              <div class="form-group">
                <label class="col-sm-2 control-label">{{ t('SETTING.IS_INPUT_COUNTED') }}</label>
                <div class="col-sm-10">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_store_isinputcounted"
                      v-model="model.is_input_counted"
                      type="checkbox"
                    >
                    <label for="chk_store_isinputcounted">{{ t('SETTING.IS_INPUT_COUNTED') }}</label>
                  </div>
                </div>
              </div>
              <!-- is_enabled -->
              <div class="form-group">
                <label class="col-sm-2 control-label">{{ t('SETTING.IS_ENABLED') }}</label>
                <div class="col-sm-10">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_store_isenabled"
                      v-model="model.is_enabled"
                      type="checkbox"
                    >
                    <label for="chk_store_isenabled">{{ t('SETTING.IS_ENABLED') }}</label>
                  </div>
                </div>
              </div>
              <!-- cost_center -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('SETTING.COSTCENTER') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <select
                    v-model.number="model.cost_center_id"
                    class="form-control"
                    required
                  >
                    <option
                      :value="null"
                      disabled
                    >
                      {{ t('SETTING.SELECT_COSTCENTER') }}
                    </option>
                    <option
                      v-for="cc in costcenters"
                      :key="cc.id"
                      :value="cc.id"
                    >
                      {{ cc.name }}
                    </option>
                  </select>
                </div>
              </div>
              <!-- description -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.description"
                    type="text"
                    class="form-control"
                    :placeholder="t('SETTING.ENTER_DESCRIPTION')"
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
  store: { type: Object, default: null },
  storeTypes: { type: Array, default: () => [] },
  costcenters: { type: Array, default: () => [] },
  contacts: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const model = reactive({
  id: props.store ? props.store.id : undefined,
  name: props.store ? props.store.name : '',
  area: props.store ? props.store.area : '',
  address: props.store ? props.store.address : '',
  longitude: props.store ? props.store.longitude : '',
  latitude: props.store ? props.store.latitude : '',
  store_type_id: props.store && props.store.store_type ? props.store.store_type.id : null,
  contact_id: props.store && props.store.contact ? props.store.contact.id : null,
  is_input_counted: props.store ? props.store.is_input_counted : false,
  is_enabled: props.store ? props.store.is_enabled : true,
  cost_center_id: props.store && props.store.cost_center ? props.store.cost_center.id : null,
  description: props.store ? props.store.description : ''
});

const dirty = reactive({
  name: false,
  area: false,
  address: false,
  longitude: false,
  latitude: false
});

function toNumber(value) {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

const areaNum = computed(() => toNumber(model.area));
const longitudeNum = computed(() => toNumber(model.longitude));
const latitudeNum = computed(() => toNumber(model.latitude));

const canSave = computed(
  () =>
    Boolean(model.name) &&
    areaNum.value !== null &&
    Boolean(model.address) &&
    longitudeNum.value !== null &&
    latitudeNum.value !== null &&
    model.store_type_id !== null &&
    model.contact_id !== null &&
    model.cost_center_id !== null
);

function ok() {
  const payload = {
    name: model.name,
    area: areaNum.value,
    address: model.address,
    longitude: longitudeNum.value,
    latitude: latitudeNum.value,
    store_type_id: model.store_type_id,
    contact_id: model.contact_id,
    is_input_counted: model.is_input_counted,
    is_enabled: model.is_enabled,
    cost_center_id: model.cost_center_id,
    description: model.description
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
