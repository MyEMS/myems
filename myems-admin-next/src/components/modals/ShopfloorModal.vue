<template>
  <!-- Add/edit dialog for one shopfloor, a port of
       views/settings/shopfloor/shopfloor.model.html + ModalAdd/EditShopfloorCtrl.
       Required: name, area, contact, cost_center.
       Checkboxes: is_input_counted(false), is_enabled(true).
       Unlike store there is no address / longitude / latitude / type block.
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
              {{ t(operation === 'add' ? 'SHOPFLOOR.ADD_SHOPFLOOR' : 'SHOPFLOOR.EDIT_SHOPFLOOR') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.SHOPFLOOR_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.SHOPFLOOR_DIALOG_DESCRIPTION_MORE')"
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
                    :placeholder="t('SETTING.INPUT_SHOPFLOOR_NAME_PLACEHOLDER')"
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
                  {{ t('SHOPFLOOR.AREA') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.area"
                    type="number"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_SHOPFLOOR_AREA_PLACEHOLDER')"
                    @blur="dirty.area = true"
                  >
                  <div
                    v-if="dirty.area && areaNum === null"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('SHOPFLOOR.INPUT_AREA') }}</small>
                  </div>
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
                      {{ t('SETTING.SELECT_SHOPFLOOR_CONTACT_PLACEHOLDER') }}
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
              <!-- cost_center -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('EQUIPMENT.COST_CENTER') }}<span class="text-danger">*</span>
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
                      {{ t('SETTING.SELECT_SHOPFLOOR_COST_CENTER_PLACEHOLDER') }}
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
              <!-- is_input_counted -->
              <div class="form-group">
                <label class="col-sm-2 control-label">{{ t('SETTING.IS_INPUT_COUNTED') }}</label>
                <div class="col-sm-10">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_shopfloor_isinputcounted"
                      v-model="model.is_input_counted"
                      type="checkbox"
                    >
                    <label for="chk_shopfloor_isinputcounted">{{ t('SETTING.IS_INPUT_COUNTED') }}</label>
                  </div>
                </div>
              </div>
              <!-- is_enabled -->
              <div class="form-group">
                <label class="col-sm-2 control-label">{{ t('SETTING.IS_ENABLED') }}</label>
                <div class="col-sm-10">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_shopfloor_isenabled"
                      v-model="model.is_enabled"
                      type="checkbox"
                    >
                    <label for="chk_shopfloor_isenabled">{{ t('SETTING.IS_ENABLED') }}</label>
                  </div>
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
                    :placeholder="t('SETTING.INPUT_SHOPFLOOR_DESCRIPTION_PLACEHOLDER')"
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
  shopfloor: { type: Object, default: null },
  costcenters: { type: Array, default: () => [] },
  contacts: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const model = reactive({
  id: props.shopfloor ? props.shopfloor.id : undefined,
  name: props.shopfloor ? props.shopfloor.name : '',
  area: props.shopfloor ? props.shopfloor.area : '',
  contact_id: props.shopfloor && props.shopfloor.contact ? props.shopfloor.contact.id : null,
  is_input_counted: props.shopfloor ? props.shopfloor.is_input_counted : false,
  is_enabled: props.shopfloor ? props.shopfloor.is_enabled : true,
  cost_center_id: props.shopfloor && props.shopfloor.cost_center ? props.shopfloor.cost_center.id : null,
  description: props.shopfloor ? props.shopfloor.description : ''
});

const dirty = reactive({
  name: false,
  area: false
});

function toNumber(value) {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

const areaNum = computed(() => toNumber(model.area));

const canSave = computed(
  () =>
    Boolean(model.name) &&
    areaNum.value !== null &&
    model.contact_id !== null &&
    model.cost_center_id !== null
);

function ok() {
  const payload = {
    name: model.name,
    area: areaNum.value,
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
