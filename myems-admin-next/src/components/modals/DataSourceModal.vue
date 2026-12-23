<template>
  <!-- Add/edit dialog for one data source, a port of
       views/settings/datasource/datasource.model.html +
       ModalAdd/EditDataSourceCtrl. name / gateway / protocol / connection
       are required; connection must be valid JSON (legacy json-syntax
       directive: empty is handled by required, non-empty must parse).
       description is optional in the legacy form (its hint block there is
       dead code behind a wrong ng-show condition). Save is disabled while
       form_datasource.$invalid. -->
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
              {{ t(operation === 'add' ? 'DATA_SOURCE.ADD_DATA_SOURCE' : 'DATA_SOURCE.EDIT_DATA_SOURCE') }}(ID:{{ model.id }})
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('SETTING.DATASOURCE_DIALOG_DESCRIPTION')"
              :more-text="t('SETTING.DATASOURCE_DIALOG_DESCRIPTION_MORE')"
            />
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
                    required
                    :placeholder="t('SETTING.INPUT_DATASOURCE_NAME_PLACEHOLDER')"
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
                <label class="col-sm-2 control-label">
                  {{ t('GATEWAY.GATEWAY') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <select
                    v-model="model.gateway_id"
                    class="form-control"
                    required
                    @blur="gatewayDirty = true"
                  >
                    <option
                      :value="null"
                      disabled
                    >
                      {{ t('GATEWAY.SELECT_GATEWAY') }}
                    </option>
                    <option
                      v-for="gateway in gateways"
                      :key="gateway.id"
                      :value="gateway.id"
                    >
                      {{ gateway.name }}
                    </option>
                  </select>
                  <div
                    v-if="gatewayDirty && !model.gateway_id"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('GATEWAY.SELECT_GATEWAY') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('DATA_SOURCE.PROTOCOL') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <select
                    v-model="model.protocol"
                    class="form-control"
                    required
                    @blur="protocolDirty = true"
                  >
                    <option
                      :value="null"
                      disabled
                    >
                      {{ t('PROTOCOL.SELECT_PROTOCOL') }}
                    </option>
                    <option
                      v-for="protocol in protocols"
                      :key="protocol.id"
                      :value="protocol.code"
                    >
                      {{ protocol.name }}
                    </option>
                  </select>
                  <div
                    v-if="protocolDirty && !model.protocol"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('DATA_SOURCE.INPUT_PROTOCOL') }}</small>
                  </div>
                </div>
              </div>
              <div
                class="form-group"
                :class="{ 'has-error': connectionDirty && connectionInvalid }"
              >
                <label class="col-sm-2 control-label">
                  {{ t('DATA_SOURCE.CONNECTION') }}(JSON)<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <textarea
                    v-model="model.connection"
                    rows="3"
                    class="form-control"
                    required
                    :placeholder="t('SETTING.INPUT_DATASOURCE_CONNECTION_PLACEHOLDER')"
                    @blur="connectionDirty = true"
                  />
                  <div
                    v-if="connectionDirty && (!model.connection || connectionInvalid)"
                    class="m-t-xs"
                  >
                    <small
                      v-if="!model.connection"
                      class="text-danger"
                    >{{ t('DATA_SOURCE.INPUT_CONNECTION') }}</small>
                    <small
                      v-if="model.connection && connectionInvalid"
                      class="text-danger"
                    >{{ t('DATA_SOURCE.INVALID_CONNECTION_JSON') }}</small>
                  </div>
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

const props = defineProps({
  operation: { type: String, required: true }, // 'add' | 'edit'
  dataSource: { type: Object, default: null },
  gateways: { type: Array, default: () => [] },
  protocols: { type: Array, default: () => [] }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// The legacy modal bound datasource.gateway.id directly; the parent used to
// copy it into datasource.gateway_id right before the request. The model here
// keeps the flat gateway_id the API expects.
const model = reactive(
  props.dataSource
    ? {
        ...props.dataSource,
        gateway_id: props.dataSource.gateway ? props.dataSource.gateway.id : null
      }
    : {
        name: '',
        gateway_id: null,
        protocol: null,
        connection: '',
        description: ''
      }
);

const nameDirty = ref(false);
const gatewayDirty = ref(false);
const protocolDirty = ref(false);
const connectionDirty = ref(false);

// Legacy jsonSyntax directive: empty passes (required handles it), a
// non-empty value must parse as JSON.
const connectionInvalid = computed(() => {
  const value = model.connection;
  if (value === null || value === undefined || String(value).trim() === '') {
    return false;
  }
  try {
    JSON.parse(value);
    return false;
  } catch {
    return true;
  }
});

const canSave = computed(
  () =>
    Boolean(model.name) &&
    Boolean(model.gateway_id) &&
    Boolean(model.protocol) &&
    Boolean(model.connection) &&
    !connectionInvalid.value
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
  background-color: rgba(0, 0, 0, 0.5);
  overflow-x: hidden;
  overflow-y: auto;
}
</style>
