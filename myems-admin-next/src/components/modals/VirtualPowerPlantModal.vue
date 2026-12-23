<template>
  <!-- Add/edit dialog for one virtual power plant, a port of
       views/settings/virtualpowerplant/virtualpowerplant.model.html +
       ModalAdd/EditVirtualPowerPlantCtrl. All rows carry cost_center /
       balancing_price_point / svg objects from the collection API; the selects
       bind to the nested id and the parent maps *_id on submit (legacy add/edit
       handlers). The legacy layout uses col-sm-2 / col-sm-10 (unlike the
       col-sm-3 / col-sm-9 of most other modals), kept here for 1:1 parity.
       NOTE: the legacy qrcode block (angular-qrcode, ng-show on the row's
       qrcode value) is not migrated, matching the other modals (zero new npm
       dependencies); the API returns qrcode = 'virtualpowerplant:' + uuid.
       Save is disabled while any required field is empty (legacy
       form_virtualpowerplant.$invalid). -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_VIRTUAL_POWER_PLANT' : 'SETTING.EDIT_VIRTUAL_POWER_PLANT') }}(ID:{{ model.id }})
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
                  {{ t('VIRTUAL_POWER_PLANT.BALANCING_PRICE_POINT') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <select
                    v-model="model.balancing_price_point.id"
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
                <label class="col-sm-2 control-label">
                  {{ t('VIRTUAL_POWER_PLANT.SVG') }}<span class="text-danger">*</span>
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
  virtualpowerplant: { type: Object, default: null },
  costcenters: { type: Array, default: () => [] },
  points: { type: Array, default: () => [] },
  svgs: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Edit copies the row (cost_center / balancing_price_point / svg may be null
// when the API could not resolve them); add starts from an empty object. The
// nested objects get a safe fallback so the v-model paths stay writable.
const model = reactive(
  props.virtualpowerplant
    ? {
        ...props.virtualpowerplant,
        cost_center: { ...(props.virtualpowerplant.cost_center || {}) },
        balancing_price_point: { ...(props.virtualpowerplant.balancing_price_point || {}) },
        svg: { ...(props.virtualpowerplant.svg || {}) }
      }
    : {
        name: '',
        cost_center: { id: '' },
        balancing_price_point: { id: '' },
        svg: { id: '' },
        description: ''
      }
);

const touched = reactive({ name: false });

// Legacy form_virtualpowerplant.$invalid: name, cost center, balancing price
// point and svg are all required (description is optional).
const canSave = computed(
  () =>
    Boolean(model.name) &&
    Boolean(model.cost_center.id) &&
    Boolean(model.balancing_price_point.id) &&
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
