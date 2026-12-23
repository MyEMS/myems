<template>
  <!-- Add/edit dialog for one FDD rule, a port of views/fdd/rule.model.html +
       ModalAdd/EditRuleCtrl. Legacy quirks kept: col-sm-2/10 layout, the
       category dropdown offers GATEWAY / DATASOURCE although the API rejects
       them, the required hint of the three plain selects renders "-", the
       message_template error block never shows in the legacy template (wrong
       form field name in ng-show) so only the save-disable effect is ported,
       the is_run_immediately checkbox label is empty and the legacy size:'xl'
       modal maps to modal-xl. -->
  <div
    class="modal myems-modal"
    tabindex="-1"
    role="dialog"
    style="display: block"
    @click.self="cancel"
  >
    <div class="modal-dialog modal-xl">
      <div class="modal-content">
        <div class="inmodal">
          <div class="modal-header">
            <h4 class="modal-title">
              {{ t(operation === 'add' ? 'FDD.ADD_RULE' : 'FDD.EDIT_RULE') }}(ID:{{ model.id }})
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
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('FDD.CATEGORY') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <select
                    v-model="model.category"
                    class="form-control m-b"
                    @blur="touched.category = true"
                  >
                    <option
                      v-for="option in categoryOptions"
                      :key="option"
                      :value="option"
                    >
                      {{ option }}
                    </option>
                  </select>
                  <div
                    v-if="touched.category && !model.category"
                    class="m-t-xs"
                  >
                    <small class="text-danger">-</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('FDD.FDD_CODE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <select
                    v-model="model.fdd_code"
                    class="form-control m-b"
                    @blur="touched.fdd_code = true"
                  >
                    <option
                      v-for="option in fddCodeOptions"
                      :key="option"
                      :value="option"
                    >
                      {{ option }}
                    </option>
                  </select>
                  <div
                    v-if="touched.fdd_code && !model.fdd_code"
                    class="m-t-xs"
                  >
                    <small class="text-danger">-</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('FDD.PRIORITY') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <select
                    v-model="model.priority"
                    class="form-control m-b"
                    @blur="touched.priority = true"
                  >
                    <option
                      v-for="option in priorityOptions"
                      :key="option"
                      :value="option"
                    >
                      {{ option }}
                    </option>
                  </select>
                  <div
                    v-if="touched.priority && !model.priority"
                    class="m-t-xs"
                  >
                    <small class="text-danger">-</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('FDD.CHANNEL') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <select
                    v-model="model.channel"
                    class="form-control m-b"
                    @blur="touched.channel = true"
                  >
                    <option
                      v-for="option in channelOptions"
                      :key="option"
                      :value="option"
                    >
                      {{ option }}
                    </option>
                  </select>
                  <div
                    v-if="touched.channel && !model.channel"
                    class="m-t-xs"
                  >
                    <small class="text-danger">-</small>
                  </div>
                </div>
              </div>
              <div
                class="form-group"
                :class="{ 'has-error': touched.expression && expressionInvalid }"
              >
                <label class="col-sm-2 control-label">
                  {{ t('FDD.EXPRESSION') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <textarea
                    v-model="model.expression"
                    rows="4"
                    type="text"
                    class="form-control"
                    @blur="touched.expression = true"
                  />
                  <div
                    v-if="touched.expression && expressionInvalid"
                    class="m-t-xs"
                  >
                    <small
                      v-if="expressionEmpty"
                      class="text-danger"
                    >{{ t('SETTING.NOT_NULLABLE') }}</small>
                    <small
                      v-else-if="expressionNotJson"
                      class="text-danger"
                    >{{ t('FDD.INVALID_EXPRESSION_JSON') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">
                  {{ t('FDD.MESSAGE_TEMPLATE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-10">
                  <textarea
                    v-model="model.message_template"
                    rows="2"
                    type="text"
                    class="form-control"
                  />
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">{{ t('FDD.IS_ENABLED') }}</label>
                <div class="col-sm-10">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_rule_is_enabled"
                      v-model="model.is_enabled"
                      type="checkbox"
                    >
                    <label for="chk_rule_is_enabled">{{ t('FDD.IS_ENABLED') }}</label>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-2 control-label">{{ t('FDD.IS_RUN_IMMEDIATELY') }}</label>
                <div class="col-sm-10">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_rule_is_run_immediately"
                      v-model="model.is_run_immediately"
                      type="checkbox"
                    >
                    <label for="chk_rule_is_run_immediately" />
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

const props = defineProps({
  operation: { type: String, required: true }, // 'add' | 'edit'
  rule: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// Legacy $scope.initExpression / initMessageTemplate (verbatim defaults).
const initExpression = [{
  sample_object_id: 1,
  limit: 1000.0,
  recipients: [{ user_id: '1' }]
}];

// Legacy ModalAddRuleCtrl: is_enabled on, is_run_immediately off, channel WEB,
// expression = JSON.stringify(initExpression), message_template = '$s1'.
// Edit copies the list row (legacy angular.copy of the row).
const model = reactive(
  props.rule
    ? { ...props.rule }
    : {
        name: '',
        is_enabled: true,
        is_run_immediately: false,
        channel: 'WEB',
        expression: JSON.stringify(initExpression),
        message_template: '$s1'
      }
);

const touched = reactive({
  name: false,
  category: false,
  fdd_code: false,
  priority: false,
  channel: false,
  expression: false
});

// Legacy select option lists, kept verbatim (including GATEWAY / DATASOURCE,
// which the API rejects - a legacy quirk).
const categoryOptions = [
  'SYSTEM', 'SPACE', 'METER', 'POINT', 'TENANT', 'STORE', 'SHOPFLOOR',
  'EQUIPMENT', 'COMBINEDEQUIPMENT', 'VIRTUALMETER', 'GATEWAY', 'DATASOURCE'
];
const priorityOptions = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const channelOptions = ['WEB', 'SMS', 'EMAIL', 'WECHAT', 'CALL'];

// Legacy updateFddCodeOptions(): bound to the category ng-change only, and
// the if/else chain has no fallback branch, so an unhandled category (or the
// initial empty one on add) keeps the previous option list.
const FDD_CODE_OPTIONS = {
  SYSTEM: ['SYSTEM01', 'SYSTEM02'],
  SPACE: ['SPACE01', 'SPACE02', 'SPACE03', 'SPACE04', 'SPACE05', 'SPACE06', 'SPACE07'],
  METER: ['METER01', 'METER02', 'METER03', 'METER04', 'METER05', 'METER06', 'METER07', 'METER08'],
  POINT: ['POINT01', 'POINT02', 'POINT03', 'POINT04'],
  TENANT: ['TENANT01', 'TENANT02', 'TENANT03', 'TENANT04', 'TENANT05', 'TENANT06', 'TENANT07'],
  STORE: ['STORE01', 'STORE02', 'STORE03', 'STORE04', 'STORE05', 'STORE06', 'STORE07'],
  SHOPFLOOR: ['SHOPFLOOR01', 'SHOPFLOOR02', 'SHOPFLOOR03', 'SHOPFLOOR04', 'SHOPFLOOR05', 'SHOPFLOOR06', 'SHOPFLOOR07'],
  EQUIPMENT: ['EQUIPMENT01', 'EQUIPMENT02', 'EQUIPMENT03', 'EQUIPMENT04', 'EQUIPMENT05', 'EQUIPMENT06', 'EQUIPMENT07'],
  COMBINEDEQUIPMENT: ['COMBINEDEQUIPMENT01', 'COMBINEDEQUIPMENT02', 'COMBINEDEQUIPMENT03', 'COMBINEDEQUIPMENT04', 'COMBINEDEQUIPMENT05', 'COMBINEDEQUIPMENT06', 'COMBINEDEQUIPMENT07'],
  VIRTUALMETER: ['VIRTUALMETER01', 'VIRTUALMETER02', 'VIRTUALMETER03', 'VIRTUALMETER04', 'VIRTUALMETER05', 'VIRTUALMETER06', 'VIRTUALMETER07'],
  GATEWAY: ['GATEWAY01'],
  DATASOURCE: ['DATASOURCE01']
};

const fddCodeOptions = ref([]);
watch(
  () => model.category,
  (category) => {
    if (FDD_CODE_OPTIONS[category]) {
      fddCodeOptions.value = FDD_CODE_OPTIONS[category];
    }
  },
  { immediate: true }
);

// Legacy jsonSyntax directive + required on the expression textarea.
const expressionEmpty = computed(() => {
  const value = model.expression;
  return value === null || value === undefined || String(value).trim() === '';
});
const expressionNotJson = computed(() => {
  if (expressionEmpty.value) return false;
  try {
    JSON.parse(model.expression);
    return false;
  } catch {
    return true;
  }
});
const expressionInvalid = computed(() => expressionEmpty.value || expressionNotJson.value);

// Legacy form_rule.$invalid gates the save button: name / category / fdd_code
// / priority / channel / expression / message_template are all required and
// the expression must parse as JSON. The message_template hint itself never
// rendered in the legacy markup (ng-show referenced the wrong field name).
const canSave = computed(
  () =>
    Boolean(model.name) &&
    Boolean(model.category) &&
    Boolean(model.fdd_code) &&
    Boolean(model.priority) &&
    Boolean(model.channel) &&
    !expressionInvalid.value &&
    Boolean(model.message_template)
);

// Legacy ok() closes the modal with $scope.rule; the whole row goes into the
// {"data": ...} envelope unchanged.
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
