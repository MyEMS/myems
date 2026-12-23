<template>
  <!-- Add/edit dialog for one energy storage container, a port of
       views/settings/energystoragecontainer/energystoragecontainer.model.html
       + ModalAdd/EditEnergyStorageContainerCtrl. Rows use col-sm-3/9. contact /
       cost_center arrive as nested objects from the collection API; the selects
       bind to the nested id and the parent maps *_id on submit (legacy add/edit
       handlers). The legacy qrcode block (angular-qrcode, ng-show on the row's
       qrcode value) is not migrated, matching the other modals; the API returns
       qrcode = 'energystoragecontainer:' + uuid.
       NOTE the contact ui-select carries no name attribute in the legacy markup,
       so its SELECT_CONTACT hint can never show there; like the photovoltaic
       power station dialog (M41) the port renders the hint on blur. -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_ENERGY_STORAGE_CONTAINER' : 'SETTING.EDIT_ENERGY_STORAGE_CONTAINER') }}(ID:{{ model.id }})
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
                    v-if="touched.name && !isFilled(model.name)"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SETTING.INPUT_NAME') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('ENERGY_STORAGE_CONTAINER.RATED_CAPACITY') }}(kWh)<span class="text-danger">*</span>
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
                    >{{ t('ENERGY_STORAGE_CONTAINER.INPUT_CAPACITY') }}</small>
                    <small
                      v-else
                      class="text-danger"
                    >{{ t('SETTING.INVALID_FORMAT') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('ENERGY_STORAGE_CONTAINER.RATED_POWER') }}(kW)<span class="text-danger">*</span>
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
                    >{{ t('ENERGY_STORAGE_CONTAINER.INPUT_CAPACITY') }}</small>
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
                    @change="touched.contact = true"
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
                <label class="col-sm-3 control-label">{{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})</label>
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
  energystoragecontainer: { type: Object, default: null }, // row for edit
  contacts: { type: Array, default: () => [] },
  costcenters: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Legacy add seeds an empty scope; Angular auto-creates the nested contact /
// cost_center paths on selection, so the port seeds them as {id: ''} (edit
// copies the row's embedded objects).
function seedModel() {
  const model = props.energystoragecontainer ? { ...props.energystoragecontainer } : {};
  for (const key of ['contact', 'cost_center']) {
    model[key] = { ...(model[key] || {}), id: model[key]?.id ?? '' };
  }
  for (const key of ['name', 'rated_capacity', 'rated_power', 'description']) {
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

// Legacy form_energystoragecontainer.$invalid: name / rated_capacity /
// rated_power required, contact / cost_center selects required.
const canSave = computed(() =>
  isFilled(model.name) &&
  isNumber(model.rated_capacity) &&
  isNumber(model.rated_power) &&
  Boolean(model.contact.id) &&
  Boolean(model.cost_center.id)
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
