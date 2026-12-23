<template>
  <!-- Add/edit dialog for one advanced report, a port of
       views/settings/advancedreport/advancedreport.model.html +
       ModalAdd/EditAdvancedReportCtrl. Legacy quirks kept: the expression
       textarea has no required attribute (only the json-syntax directive, so
       an empty value passes the form and the API rejects it), the checkbox
       labels are empty, and the legacy size:'xl' modal maps to modal-xl.
       The legacy daterangepicker (YYYY-MM-DD HH:mm:ss) is replaced by a
       native datetime-local input like the api key / tariff modals, so there
       is no new npm dependency. -->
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
              {{ t(operation === 'add' ? 'ADVANCED_REPORT.ADD_ADVANCED_REPORT' : 'ADVANCED_REPORT.EDIT_ADVANCED_REPORT') }}(ID:{{ model.id }})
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
              <div class="hr-line-dashed" />
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('ADVANCED_REPORT.IS_ENABLED') }}</label>
                <div class="col-sm-9">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_advancedreport_is_enabled"
                      v-model="model.is_enabled"
                      type="checkbox"
                    >
                    <label for="chk_advancedreport_is_enabled" />
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('ADVANCED_REPORT.NEXT_RUN_DATETIME') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-6">
                  <input
                    v-model="model.next_run_datetime"
                    type="datetime-local"
                    class="form-control"
                    :placeholder="t('SETTING.SELECT_DATE')"
                    step="1"
                  >
                </div>
              </div>
              <div
                class="form-group"
                :class="{ 'has-error': touched.expression && expressionInvalid }"
              >
                <label class="col-sm-3 control-label">
                  {{ t('ADVANCED_REPORT.EXPRESSION') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <textarea
                    v-model="model.expression"
                    rows="4"
                    class="form-control"
                    @blur="touched.expression = true"
                  />
                  <div
                    v-if="touched.expression && expressionInvalid"
                    class="m-t-xs"
                  >
                    <small class="text-danger">{{ t('ADVANCED_REPORT.INVALID_EXPRESSION_JSON') }}</small>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="col-sm-3 control-label">{{ t('ADVANCED_REPORT.IS_RUN_IMMEDIATELY') }}</label>
                <div class="col-sm-9">
                  <div class="checkbox checkbox-success">
                    <input
                      id="chk_advancedreport_is_run_immediately"
                      v-model="model.is_run_immediately"
                      type="checkbox"
                    >
                    <label for="chk_advancedreport_is_run_immediately" />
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
import { computed, onBeforeUnmount, onMounted, reactive } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps({
  operation: { type: String, required: true }, // 'add' | 'edit'
  advancedreport: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

// trim the API value (YYYY-MM-DDTHH:mm:ss) down to the datetime-local format
function toInputValue(value) {
  return value ? String(value).substring(0, 16) : '';
}

// restore seconds so the API's "%Y-%m-%dT%H:%M:%S" parse succeeds
function toApiValue(value) {
  if (!value) return value;
  if (value.length >= 19) return value.substring(0, 19);
  if (value.length === 16) return value + ':00';
  return value;
}

// format a Date as a datetime-local value (YYYY-MM-DDTHH:mm)
function formatLocal(date) {
  const p = (n) => String(n).padStart(2, '0');
  return date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate()) +
    'T' + p(date.getHours()) + ':' + p(date.getMinutes());
}

// Legacy ModalAddAdvancedReportCtrl: is_enabled on, is_run_immediately off,
// expression = JSON.stringify({}) and next_run_datetime = moment().add(10, 'm').
// Edit copies the row (legacy angular.copy of the list row).
const plusTen = new Date();
plusTen.setMinutes(plusTen.getMinutes() + 10);

const model = reactive(
  props.advancedreport
    ? {
        ...props.advancedreport,
        next_run_datetime: toInputValue(props.advancedreport.next_run_datetime)
      }
    : {
        name: '',
        is_enabled: true,
        is_run_immediately: false,
        expression: JSON.stringify({}),
        next_run_datetime: formatLocal(plusTen)
      }
);

const touched = reactive({ name: false, expression: false });

// Legacy jsonSyntax directive: empty passes (no required attribute either),
// a non-empty value must parse as JSON (ADVANCED_REPORT.INVALID_EXPRESSION_JSON).
const expressionInvalid = computed(() => {
  const value = model.expression;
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

// Legacy form_advancedreport.$invalid gates the save button: name and
// next_run_datetime are required, the expression only fails on bad JSON.
const canSave = computed(
  () =>
    Boolean(model.name) &&
    Boolean(model.next_run_datetime) &&
    !expressionInvalid.value
);

// Legacy ok(): moment(next_run_datetime).format().slice(0, 19) -> keep the
// whole row in the {"data": ...} envelope with the API datetime format.
function ok() {
  emit('save', { ...model, next_run_datetime: toApiValue(model.next_run_datetime) });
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
