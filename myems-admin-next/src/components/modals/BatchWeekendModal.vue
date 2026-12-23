<template>
  <!-- Batch weekend non working day dialog, a port of
       views/settings/workingcalendar/batch-weekend-nonworkingday.model.html
       + ModalBatchAddWeekendNonWorkingDayCtrl.
       It only collects startDate / endDate / description; the parent tab does
       the weekend expansion and posting (as the legacy handleBatchAddWeekend).
       The legacy had no collapsible description block here, so none is rendered.
       Default startDate = today, endDate = today + 1 month, matching the legacy
       moment() defaults. Native date inputs yield "YYYY-MM-DD". -->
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
              {{ t('SETTING.BATCH_ADD_WEEKEND') }}
            </h4>
          </div>
          <div class="modal-body">
            <form
              class="form-horizontal"
              novalidate
              @submit.prevent
            >
              <!-- startDate -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.START_DATE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-5">
                  <input
                    v-model="model.startDate"
                    type="date"
                    class="form-control"
                    required
                    :title="t('SETTING.SELECT_DATE')"
                  >
                </div>
              </div>
              <!-- endDate -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.END_DATE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-5">
                  <input
                    v-model="model.endDate"
                    type="date"
                    class="form-control"
                    required
                    :title="t('SETTING.SELECT_DATE')"
                  >
                </div>
              </div>
              <div class="hr-line-dashed" />
              <!-- description -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('SETTING.DESCRIPTION') }} ({{ t('SETTING.OPTIONAL') }})
                </label>
                <div class="col-sm-8">
                  <input
                    v-model="model.description"
                    type="text"
                    class="form-control"
                    :placeholder="t('SETTING.INPUT_NON_WORKING_DAY_DESCRIPTION_PLACEHOLDER')"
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
  workingCalendar: { type: Object, default: null }
});

const emit = defineEmits(['submit', 'cancel']);

const { t } = useI18n();

function format(date) {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return date.getFullYear() + '-' + m + '-' + d;
}

const now = new Date();
const inOneMonth = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());

const model = reactive({
  startDate: format(now),
  endDate: format(inOneMonth),
  description: ''
});

const canSave = computed(() => Boolean(model.startDate) && Boolean(model.endDate));

function ok() {
  emit('submit', {
    startDate: model.startDate,
    endDate: model.endDate,
    description: model.description,
    workingCalendarId: props.workingCalendar ? props.workingCalendar.id : null
  });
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
