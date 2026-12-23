<template>
  <!-- Add/edit dialog for one non working day, a port of
       views/settings/workingcalendar/nonworkingday.model.html
       + ModalAdd/EditNonWorkingDayCtrl.
       Required: date_local. Optional: description. The legacy used the
       date-range-picker directive (singleDatePicker); the zero-dependency
       equivalent is a native HTML date input, which already yields the
       "YYYY-MM-DD" string the API expects. On save the working_calendar_id is
       attached from the current calendar (as the legacy ok() did). -->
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
              {{ t(operation === 'add' ? 'SETTING.ADD_NON_WORKING_DAY' : 'SETTING.EDIT_NON_WORKING_DAY') }}
            </h4>
          </div>
          <div class="modal-body">
            <CollapseAlert
              :text="t('WORKING_CALENDAR.NON_WORKING_DAY_DIALOG_DESCRIPTION')"
              :more-text="t('WORKING_CALENDAR.NON_WORKING_DAY_DIALOG_DESCRIPTION_MORE')"
            />
            <form
              class="form-horizontal"
              novalidate
              @submit.prevent
            >
              <!-- date_local -->
              <div class="form-group">
                <label class="col-sm-3 control-label">
                  {{ t('WORKING_CALENDAR.DATE') }}<span class="text-danger">*</span>
                </label>
                <div class="col-sm-9">
                  <input
                    v-model="model.date_local"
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
                <div class="col-sm-9">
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
import CollapseAlert from '@/components/CollapseAlert.vue';

const props = defineProps({
  operation: { type: String, required: true },
  nonWorkingDay: { type: Object, default: null },
  workingCalendar: { type: Object, default: null }
});

const emit = defineEmits(['save', 'cancel']);

const { t } = useI18n();

function today() {
  const now = new Date();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return now.getFullYear() + '-' + m + '-' + d;
}

const model = reactive({
  id: props.nonWorkingDay ? props.nonWorkingDay.id : undefined,
  date_local: props.nonWorkingDay ? props.nonWorkingDay.date_local : today(),
  description: props.nonWorkingDay ? props.nonWorkingDay.description : ''
});

const canSave = computed(() => Boolean(model.date_local));

function ok() {
  const payload = {
    working_calendar_id: props.workingCalendar ? props.workingCalendar.id : null,
    date_local: model.date_local,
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
