<template>
  <!-- Add/edit dialog for one point, a port of
       views/settings/datasource/point.model.html + ModalAdd/EditPointCtrl.
       Required: name (col-sm-4/8), object_type (disabled while editing),
       units, high_limit, low_limit, ratio, offset_constant, address (JSON).
       Optional: description, higher_limit, lower_limit, faults (JSON),
       definitions (JSON). The legacy json-syntax directive passes empty
       optional JSON; range hints and the save-button guard mirror the
       template's ng-disabled expression. object_type changes in the add
       dialog reset is_virtual ($watch in ModalAddPointCtrl). -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_POINT' : 'SETTING.EDIT_POINT') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.POINT_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.POINT_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              @submit.prevent
            >
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('SETTING.NAME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.name"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_POINT_NAME_PLACEHOLDER')"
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
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('POINT.OBJECT_TYPE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <select
                    v-model="model.object_type"
                    class="form-control m-b"
                    :disabled="operation === 'edit'"
                  >
                    <option value="ENERGY_VALUE">
                      {{ t('POINT.ENERGY_VALUE') }}
                    </option>
                    <option value="ANALOG_VALUE">
                      {{ t('POINT.ANALOG_VALUE') }}
                    </option>
                    <option value="DIGITAL_VALUE">
                      {{ t('POINT.DIGITAL_VALUE') }}
                    </option>
                    <option value="TEXT_VALUE">
                      {{ t('POINT.TEXT_VALUE') }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('POINT.UNIT') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.units"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_POINT_UNIT_PLACEHOLDER')"
                    @blur="unitsDirty = true"
                  >
                  <div
                    v-if="unitsDirty && !model.units"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_UNIT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('POINT.HIGH_LIMIT') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.high_limit"
                    type="number"
                    class="form-control"
                    required
                    :placeholder="t('POINT.INPUT_HIGH_LIMIT')"
                    @blur="highDirty = true"
                  >
                  <div
                    v-if="highDirty"
                    class="m-t-xs"
                  >
                    <small
                      v-if="!isSet(model.high_limit)"
                      class="text-danger"
                    >{{ t('POINT.INPUT_HIGH_LIMIT') }}</small>
                    <small
                      v-if="lowHighInvalid"
                      class="text-danger"
                    >{{ t('POINT.INVALID_RANGE_HINT') }}</small>
                    <small
                      v-if="highHigherInvalid"
                      class="text-danger"
                    >{{ t('POINT.INVALID_RANGE_HINT_2') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('POINT.LOW_LIMIT') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.low_limit"
                    type="number"
                    class="form-control"
                    required
                    :placeholder="t('POINT.INPUT_LOW_LIMIT')"
                    @blur="lowDirty = true"
                  >
                  <div
                    v-if="lowDirty"
                    class="m-t-xs"
                  >
                    <small
                      v-if="!isSet(model.low_limit)"
                      class="text-danger"
                    >{{ t('POINT.INPUT_LOW_LIMIT') }}</small>
                    <small
                      v-if="lowHighInvalid"
                      class="text-danger"
                    >{{ t('POINT.INVALID_RANGE_HINT') }}</small>
                    <small
                      v-if="lowerLowInvalid"
                      class="text-danger"
                    >{{ t('POINT.INVALID_RANGE_HINT_3') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <h3 style="text-align: center;">
                  {{ t('POINT.OUTPUT_FUNCTION') }}
                </h3>
                <label class="col-sm-4 control-label">
                  {{ t('POINT.RATIO') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.ratio"
                    type="number"
                    class="form-control"
                    required
                    :placeholder="t('POINT.INPUT_RATIO')"
                    @blur="ratioDirty = true"
                  >
                  <div
                    v-if="ratioDirty && !isSet(model.ratio)"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('POINT.INPUT_RATIO') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('POINT.OFFSET_CONSTANT') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.offset_constant"
                    type="number"
                    class="form-control"
                    required
                    :placeholder="t('POINT.INPUT_OFFSET_CONSTANT')"
                    @blur="offsetDirty = true"
                  >
                  <div
                    v-if="offsetDirty && !isSet(model.offset_constant)"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('POINT.INPUT_OFFSET_CONSTANT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">{{ t('POINT.IS_VIRTUAL') }}</label>
                <div class="col-sm-8">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_point_isvirtual"
                      v-model="model.is_virtual"
                      type="checkbox"
                      :disabled="isVirtualDisabled"
                    >
                    <label for="chk_point_isvirtual">{{ t('POINT.IS_VIRTUAL') }}</label>
                  </div>
                </div>
              </div>
              <div
                class="form-group"
                :class="{ 'has-error': addressDirty && (!model.address || addressInvalid) }"
              >
                <label class="col-sm-4 control-label">
                  {{ t('POINT.ADDRESS') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <textarea
                    v-model="model.address"
                    rows="3"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_POINT_ADDRESS_PLACEHOLDER')"
                    @blur="addressDirty = true"
                  />
                  <div
                    v-if="addressDirty && (!model.address || addressInvalid)"
                    class="m-t-xs"
                  >
                    <small
                      v-if="!model.address"
                      class="text-danger"
                    >{{ t('POINT.INPUT_ADDRESS') }}</small>
                    <small
                      v-if="model.address && addressInvalid"
                      class="text-danger"
                    >{{ t('POINT.INVALID_ADDRESS_JSON') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.description"
                    type="text"
                    class="form-control"
                    :placeholder="t('SETTING.ENTER_DESCRIPTION')"
                  >
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('POINT.HIGHER_LIMIT') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.higher_limit"
                    type="number"
                    class="form-control"
                    :placeholder="t('POINT.INPUT_HIGHER_LIMIT')"
                    @blur="higherDirty = true"
                  >
                  <div
                    v-if="higherDirty"
                    class="m-t-xs"
                  >
                    <small
                      v-if="lowerHigherInvalid"
                      class="text-danger"
                    >{{ t('POINT.INVALID_RANGE_HINT_1') }}</small>
                    <small
                      v-if="highHigherInvalid"
                      class="text-danger"
                    >{{ t('POINT.INVALID_RANGE_HINT_2') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-4 control-label">
                  {{ t('POINT.LOWER_LIMIT') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.lower_limit"
                    type="number"
                    class="form-control"
                    :placeholder="t('POINT.INPUT_LOWER_LIMIT')"
                    @blur="lowerDirty = true"
                  >
                  <div
                    v-if="lowerDirty"
                    class="m-t-xs"
                  >
                    <small
                      v-if="lowerHigherInvalid"
                      class="text-danger"
                    >{{ t('POINT.INVALID_RANGE_HINT_1') }}</small>
                    <small
                      v-if="lowerLowInvalid"
                      class="text-danger"
                    >{{ t('POINT.INVALID_RANGE_HINT_3') }}</small>
                  </div>
                </div>
              </div>
              <div
                class="form-group"
                :class="{ 'has-error': faultsDirty && faultsInvalid }"
              >
                <label class="col-sm-4 control-label">
                  {{ t('POINT.FAULTS') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-8">
                  <textarea
                    v-model="model.faults"
                    rows="3"
                    class="form-control"
                    :placeholder="t('SETTING.INPUT_POINT_FAULTS_PLACEHOLDER')"
                    @blur="faultsDirty = true"
                  />
                  <div
                    v-if="faultsDirty && faultsInvalid"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('POINT.INVALID_FAULTS_JSON') }}</small>
                  </div>
                </div>
              </div>
              <div
                class="form-group"
                :class="{ 'has-error': definitionsDirty && definitionsInvalid }"
              >
                <label class="col-sm-4 control-label">
                  {{ t('POINT.DEFINITIONS') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-8">
                  <textarea
                    v-model="model.definitions"
                    rows="3"
                    class="form-control"
                    :placeholder="t('SETTING.INPUT_POINT_DEFINITIONS_PLACEHOLDER')"
                    @blur="definitionsDirty = true"
                  />
                  <div
                    v-if="definitionsDirty && definitionsInvalid"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('POINT.INVALID_DEFINITIONS_JSON') }}</small>
                  </div>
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
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';

const props = defineProps({
  operation: { type: String, required: true }, // 'add' | 'edit'
  point: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Legacy ModalAddPointCtrl initialised ratio / offset_constant /
// object_type / is_virtual only; the remaining text inputs were undefined.
const model = reactive(
  props.point
    ? { ...props.point }
    : {
        name: '',
        object_type: 'ENERGY_VALUE',
        units: '',
        high_limit: '',
        low_limit: '',
        ratio: 1,
        offset_constant: 0,
        is_virtual: false,
        address: '',
        description: '',
        higher_limit: '',
        lower_limit: '',
        faults: '',
        definitions: ''
      }
);

const nameDirty = ref(false);
const unitsDirty = ref(false);
const highDirty = ref(false);
const lowDirty = ref(false);
const ratioDirty = ref(false);
const offsetDirty = ref(false);
const addressDirty = ref(false);
const higherDirty = ref(false);
const lowerDirty = ref(false);
const faultsDirty = ref(false);
const definitionsDirty = ref(false);

// AngularJS number inputs yielded undefined for an empty box, so the legacy
// guards (x != null, x >= y) only fired with both sides present; the helpers
// reproduce that with the '' the Vue inputs produce.
function isSet(value) {
  return value !== null && value !== undefined && value !== '';
}

function toNumber(value) {
  return isSet(value) ? Number(value) : null;
}

// Legacy jsonSyntax directive: empty passes, non-empty must parse.
function jsonInvalid(value) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return false;
  }
  try {
    JSON.parse(value);
    return false;
  } catch {
    return true;
  }
}

const addressInvalid = computed(() => jsonInvalid(model.address));
const faultsInvalid = computed(() => jsonInvalid(model.faults));
const definitionsInvalid = computed(() => jsonInvalid(model.definitions));

const lowHighInvalid = computed(() => {
  const low = toNumber(model.low_limit);
  const high = toNumber(model.high_limit);
  return low !== null && high !== null && low >= high;
});

const highHigherInvalid = computed(() => {
  const high = toNumber(model.high_limit);
  const higher = toNumber(model.higher_limit);
  return high !== null && higher !== null && high >= higher;
});

const lowerLowInvalid = computed(() => {
  const low = toNumber(model.low_limit);
  const lower = toNumber(model.lower_limit);
  return low !== null && lower !== null && lower >= low;
});

const lowerHigherInvalid = computed(() => {
  const lower = toNumber(model.lower_limit);
  const higher = toNumber(model.higher_limit);
  return lower !== null && higher !== null && lower >= higher;
});

const isVirtualDisabled = computed(
  () => model.object_type === 'DIGITAL_VALUE' || model.object_type === 'TEXT_VALUE'
);

// Legacy form_point.$invalid (required + jsonSyntax) followed by the
// range guards spelled out in the template's ng-disabled expression.
const canSave = computed(
  () =>
    Boolean(model.name) &&
    Boolean(model.object_type) &&
    Boolean(model.units) &&
    isSet(model.high_limit) &&
    isSet(model.low_limit) &&
    isSet(model.ratio) &&
    isSet(model.offset_constant) &&
    Boolean(model.address) &&
    !addressInvalid.value &&
    !faultsInvalid.value &&
    !definitionsInvalid.value &&
    !lowHighInvalid.value &&
    !highHigherInvalid.value &&
    !lowerLowInvalid.value &&
    !lowerHigherInvalid.value
);

// ModalAddPointCtrl: $watch("point.object_type") resets is_virtual to false
// on every change; the edit dialog does not register that watcher.
watch(
  () => model.object_type,
  () => {
    if (props.operation === 'add') {
      model.is_virtual = false;
    }
  }
);

function ok() {
  emit('save', {
    ...model,
    high_limit: toNumber(model.high_limit),
    low_limit: toNumber(model.low_limit),
    higher_limit: toNumber(model.higher_limit),
    lower_limit: toNumber(model.lower_limit),
    ratio: toNumber(model.ratio),
    offset_constant: toNumber(model.offset_constant),
    is_virtual: Boolean(model.is_virtual),
    address: model.address,
    description: model.description ? model.description : null,
    faults: isSet(model.faults) ? model.faults : null,
    definitions: isSet(model.definitions) ? model.definitions : null
  });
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
  background-color: rgba(0, 0, 0, 0.5);
  overflow-x: hidden;
  overflow-y: auto;
}
</style>
