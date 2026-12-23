<template>
  <!-- Add/edit dialog for one tenant, a port of
       views/settings/tenant/tenant.model.html + ModalAdd/EditTenantCtrl.
       Required: name, area, buildings, floors, rooms, tenant_type, contact,
       lease_number, lease_start_datetime, lease_end_datetime, cost_center.
       Checkboxes: is_input_counted(false), is_enabled(true), is_key_tenant(false),
       is_in_lease(false).
       Date fields use HTML5 datetime-local (no moment, no new deps).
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
              {{ t(operation === 'add' ? 'SETTING.ADD_TENANT' : 'SETTING.EDIT_TENANT') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.TENANT_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.TENANT_DIALOG_DESCRIPTION_MORE')"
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
                    :placeholder="t('SETTING.INPUT_TENANT_NAME_PLACEHOLDER')"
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
              <!-- buildings -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('TENANT.BUILDINGS') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.buildings"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('TENANT.INPUT_BUILDINGS')"
                    @blur="dirty.buildings = true"
                  >
                  <div
                    v-if="dirty.buildings && !model.buildings"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('TENANT.INPUT_BUILDINGS') }}</small>
                  </div>
                </div>
              </div>
              <!-- floors -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('TENANT.FLOORS') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.floors"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('TENANT.INPUT_FLOORS')"
                    @blur="dirty.floors = true"
                  >
                  <div
                    v-if="dirty.floors && !model.floors"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('TENANT.INPUT_FLOORS') }}</small>
                  </div>
                </div>
              </div>
              <!-- rooms -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('TENANT.ROOMS') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.rooms"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('TENANT.INPUT_ROOMS')"
                    @blur="dirty.rooms = true"
                  >
                  <div
                    v-if="dirty.rooms && !model.rooms"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('TENANT.INPUT_ROOMS') }}</small>
                  </div>
                </div>
              </div>
              <!-- tenant_type -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('TENANT.TYPE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <select
                    v-model.number="model.tenant_type_id"
                    class="form-control"
                    required
                  >
                    <option
                      :value="null"
                      disabled
                    >
                      {{ t('SETTING.SELECT_TENANT_TYPE') }}
                    </option>
                    <option
                      v-for="tt in tenantTypes"
                      :key="tt.id"
                      :value="tt.id"
                    >
                      {{ tt.name }}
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
                      id="chk_tenant_isinputcounted"
                      v-model="model.is_input_counted"
                      type="checkbox"
                    >
                    <label for="chk_tenant_isinputcounted">{{ t('SETTING.IS_INPUT_COUNTED') }}</label>
                  </div>
                </div>
              </div>
              <!-- is_enabled -->
              <div class="form-group">
                <label class="col-sm-2 control-label">{{ t('SETTING.IS_ENABLED') }}</label>
                <div class="col-sm-10">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_tenant_isenabled"
                      v-model="model.is_enabled"
                      type="checkbox"
                    >
                    <label for="chk_tenant_isenabled">{{ t('SETTING.IS_ENABLED') }}</label>
                  </div>
                </div>
              </div>
              <!-- is_key_tenant -->
              <div class="form-group">
                <label class="col-sm-2 control-label">{{ t('TENANT.IS_KEY_TENANT') }}</label>
                <div class="col-sm-10">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_tenant_iskeytenant"
                      v-model="model.is_key_tenant"
                      type="checkbox"
                    >
                    <label for="chk_tenant_iskeytenant">{{ t('TENANT.IS_KEY_TENANT') }}</label>
                  </div>
                </div>
              </div>
              <!-- lease_number -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('TENANT.LEASE_NUMBER') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.lease_number"
                    type="text"
                    class="form-control"
                    required
                    :placeholder="t('TENANT.INPUT_LEASE_NUMBER')"
                    @blur="dirty.lease_number = true"
                  >
                  <div
                    v-if="dirty.lease_number && !model.lease_number"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('TENANT.INPUT_LEASE_NUMBER') }}</small>
                  </div>
                </div>
              </div>
              <!-- lease_start_datetime -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('TENANT.LEASE_START_DATETIME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.lease_start_datetime"
                    type="datetime-local"
                    class="form-control"
                    required
                    @change="dirty.lease = true"
                  >
                </div>
              </div>
              <!-- lease_end_datetime -->
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('TENANT.LEASE_END_DATETIME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <input
                    v-model="model.lease_end_datetime"
                    type="datetime-local"
                    class="form-control"
                    required
                    @change="dirty.lease = true"
                  >
                  <div
                    v-if="dirty.lease && leaseDateInvalid"
                    class="text-danger m-t-xs"
                  >
                    {{ t('TENANT.END_BEFORE_START_WARNING') }}
                  </div>
                </div>
              </div>
              <!-- is_in_lease -->
              <div class="form-group">
                <label class="col-sm-2 control-label">{{ t('TENANT.IS_IN_LEASE') }}</label>
                <div class="col-sm-10">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_tenant_isinlease"
                      v-model="model.is_in_lease"
                      type="checkbox"
                    >
                    <label for="chk_tenant_isinlease">{{ t('TENANT.IS_IN_LEASE') }}</label>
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
  tenant: { type: Object, default: null },
  tenantTypes: { type: Array, default: () => [] },
  costcenters: { type: Array, default: () => [] },
  contacts: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

const model = reactive({
  id: props.tenant ? props.tenant.id : undefined,
  name: props.tenant ? props.tenant.name : '',
  area: props.tenant ? props.tenant.area : '',
  buildings: props.tenant ? props.tenant.buildings : '',
  floors: props.tenant ? props.tenant.floors : '',
  rooms: props.tenant ? props.tenant.rooms : '',
  tenant_type_id: props.tenant && props.tenant.tenant_type ? props.tenant.tenant_type.id : null,
  contact_id: props.tenant && props.tenant.contact ? props.tenant.contact.id : null,
  is_input_counted: props.tenant ? props.tenant.is_input_counted : false,
  is_enabled: props.tenant ? props.tenant.is_enabled : true,
  is_key_tenant: props.tenant ? props.tenant.is_key_tenant : false,
  lease_number: props.tenant ? props.tenant.lease_number : '',
  lease_start_datetime: props.tenant && props.tenant.lease_start_datetime
    ? props.tenant.lease_start_datetime.substring(0, 16)
    : '',
  lease_end_datetime: props.tenant && props.tenant.lease_end_datetime
    ? props.tenant.lease_end_datetime.substring(0, 16)
    : '',
  is_in_lease: props.tenant ? props.tenant.is_in_lease : false,
  cost_center_id: props.tenant && props.tenant.cost_center ? props.tenant.cost_center.id : null,
  description: props.tenant ? props.tenant.description : ''
});

const dirty = reactive({
  name: false,
  area: false,
  buildings: false,
  floors: false,
  rooms: false,
  lease_number: false,
  lease: false
});

function toNumber(value) {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

const areaNum = computed(() => toNumber(model.area));

const leaseDateInvalid = computed(() => {
  if (!model.lease_start_datetime || !model.lease_end_datetime) return false;
  return model.lease_end_datetime <= model.lease_start_datetime;
});

const canSave = computed(
  () =>
    Boolean(model.name) &&
    areaNum.value !== null &&
    Boolean(model.buildings) &&
    Boolean(model.floors) &&
    Boolean(model.rooms) &&
    model.tenant_type_id !== null &&
    model.contact_id !== null &&
    Boolean(model.lease_number) &&
    Boolean(model.lease_start_datetime) &&
    Boolean(model.lease_end_datetime) &&
    !leaseDateInvalid.value &&
    model.cost_center_id !== null
);

function ok() {
  const payload = {
    name: model.name,
    area: areaNum.value,
    buildings: model.buildings,
    floors: model.floors,
    rooms: model.rooms,
    tenant_type_id: model.tenant_type_id,
    contact_id: model.contact_id,
    is_input_counted: model.is_input_counted,
    is_enabled: model.is_enabled,
    is_key_tenant: model.is_key_tenant,
    lease_number: model.lease_number,
    lease_start_datetime: model.lease_start_datetime.length > 0
      ? model.lease_start_datetime.substring(0, 19)
      : null,
    lease_end_datetime: model.lease_end_datetime.length > 0
      ? model.lease_end_datetime.substring(0, 19)
      : null,
    is_in_lease: model.is_in_lease,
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
