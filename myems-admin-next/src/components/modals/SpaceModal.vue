<template>
  <!-- Add/edit dialog for one space, a port of
       views/settings/space/space.model.html + ModalAdd/EditSpaceCtrl.
       Required: name, area, number_of_occupants, timezone, cost_center.
       Optional: contact, longitude, latitude, description.
       Checkboxes: is_input_counted (default true), is_output_counted (default true).
       parent_space_id comes from the tree selection (add) or existing data (edit).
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
              {{ t(operation === 'add' ? 'SETTING.ADD_SPACE' : 'SETTING.EDIT_SPACE') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.SPACE_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.SPACE_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              novalidate
              @submit.prevent
            >
              <!-- name -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_SPACE_NAME_PLACEHOLDER')"
                    @blur="nameDirty = true"
                  >
                  <div
                    v-if="nameDirty && !model.name"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_NAME') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <!-- area -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SPACE.AREA') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.area"
                    type="number"
                    step="0.01"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_SPACE_AREA_PLACEHOLDER')"
                    @blur="areaDirty = true"
                  >
                  <div
                    v-if="areaDirty && areaNumber === null"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_SPACE_AREA_PLACEHOLDER') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.NUMBER_OF_OCCUPANTS') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.number_of_occupants"
                    type="number"
                    step="1"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_SPACE_NUMBER_OF_OCCUPANTS_PLACEHOLDER')"
                    @blur="occupantsDirty = true"
                  >
                  <div
                    v-if="occupantsDirty && occupantsNumber === null"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_SPACE_NUMBER_OF_OCCUPANTS_PLACEHOLDER') }}</small>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <!-- contact (optional) -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.CONTACT') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
                  <select
                    v-model.number="model.contact_id"
                    class="form-control"
                  >
                    <option :value="null">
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
              <!-- timezone (required) -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.TIMEZONE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <select
                    v-model.number="model.timezone_id"
                    class="form-control"
                    required
                  >
                    <option
                      :value="null"
                      disabled
                    >
                      {{ t('SETTING.SELECT_TIMEZONE') }}
                    </option>
                    <option
                      v-for="tz in timezones"
                      :key="tz.id"
                      :value="tz.id"
                    >
                      {{ translateFlatKey('TIMEZONE', tz.name) }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <!-- checkboxes -->
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('SETTING.IS_INPUT_COUNTED') }}</label>
                <div class="col-sm-9">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_space_is_input_counted"
                      v-model="model.is_input_counted"
                      type="checkbox"
                    >
                    <label for="chk_space_is_input_counted">{{ t('SETTING.IS_INPUT_COUNTED') }}</label>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('SETTING.IS_OUTPUT_COUNTED') }}</label>
                <div class="col-sm-9">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_space_is_output_counted"
                      v-model="model.is_output_counted"
                      type="checkbox"
                    >
                    <label for="chk_space_is_output_counted">{{ t('SETTING.IS_OUTPUT_COUNTED') }}</label>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <!-- cost center (required) -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.COSTCENTER') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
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
                      v-for="cc in costCenters"
                      :key="cc.id"
                      :value="cc.id"
                    >
                      {{ cc.name }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <!-- longitude / latitude (optional) -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SPACE.LONGITUDE') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.longitude"
                    type="number"
                    step="0.000001"
                    class="form-control"
                    :placeholder="t('SETTING.INPUT_SPACE_LONGITUDE_PLACEHOLDER')"
                  >
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SPACE.LATITUDE') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
                  <div class="input-group">
                    <input
                      v-model="model.latitude"
                      type="number"
                      step="0.000001"
                      class="form-control"
                      :placeholder="t('SETTING.INPUT_SPACE_LATITUDE_PLACEHOLDER')"
                    >
                    <span class="input-group-btn">
                      <a
                        class="btn btn-default"
                        :href="mapboxUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <i class="fa fa-map-marker" />
                      </a>
                    </span>
                  </div>
                </div>
              </div>
              <div class="hr-line-dashed" />
              <!-- description (optional) -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-9">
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
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import { translateFlatKey } from '@/utils/i18nLookup';

const props = defineProps({
  operation: { type: String, required: true }, // 'add' | 'edit'
  space: { type: Object, default: null },
  parentSpaceId: { type: Number, default: null },
  timezones: { type: Array, default: () => [] },
  costCenters: { type: Array, default: () => [] },
  contacts: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const model = reactive({
  id: props.space ? props.space.id : undefined,
  name: props.space ? props.space.name : '',
  area: props.space ? props.space.area : '',
  number_of_occupants: props.space ? props.space.number_of_occupants : '',
  contact_id: props.space && props.space.contact ? props.space.contact.id : null,
  timezone_id: props.space && props.space.timezone ? props.space.timezone.id : null,
  is_input_counted: props.space ? props.space.is_input_counted : true,
  is_output_counted: props.space ? props.space.is_output_counted : true,
  cost_center_id: props.space && props.space.cost_center ? props.space.cost_center.id : null,
  longitude: props.space ? props.space.longitude : '',
  latitude: props.space ? props.space.latitude : '',
  description: props.space ? props.space.description : ''
});

const nameDirty = ref(false);
const areaDirty = ref(false);
const occupantsDirty = ref(false);

function toNumber(value) {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

const areaNumber = computed(() => toNumber(model.area));
const occupantsNumber = computed(() => toNumber(model.number_of_occupants));

const canSave = computed(
  () =>
    Boolean(model.name) &&
    areaNumber.value !== null &&
    occupantsNumber.value !== null &&
    model.timezone_id !== null &&
    model.cost_center_id !== null
);

const mapboxUrl = computed(() => {
  const lon = toNumber(model.longitude) ?? 0;
  const lat = toNumber(model.latitude) ?? 0;
  return 'https://www.mapquest.com/us/search/' + lon + ',' + lat;
});

function ok() {
  const payload = {
    name: model.name,
    area: areaNumber.value,
    number_of_occupants: occupantsNumber.value,
    contact_id: model.contact_id,
    timezone_id: model.timezone_id,
    is_input_counted: model.is_input_counted,
    is_output_counted: model.is_output_counted,
    cost_center_id: model.cost_center_id,
    longitude: toNumber(model.longitude),
    latitude: toNumber(model.latitude),
    description: model.description,
    parent_space_id: props.operation === 'add'
      ? props.parentSpaceId
      : (props.space && props.space.parent_space ? props.space.parent_space.id : null)
  };
  if (model.id != null) {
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
