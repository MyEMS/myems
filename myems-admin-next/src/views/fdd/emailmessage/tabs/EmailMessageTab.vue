<template>
  <div class="panel-body">
    <input
      v-model="searchKeyword"
      type="text"
      class="form-control m-b-xs"
      :placeholder="t('SETTING.SEARCH')"
    >
    <DataTable
      :columns="columns"
      :rows="filteredRows"
      :page-size="20"
      :empty-text="emptyText"
    >
      <template #cell-created_datetime="{ row }">
        {{ formatTs(row.created_datetime) }}
      </template>
      <template #cell-scheduled_datetime="{ row }">
        {{ formatTs(row.scheduled_datetime) }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
      </template>
    </DataTable>

    <AppConfirm
      v-if="deleting"
      :title="t('SWEET.TITLE')"
      :text="t('SWEET.TEXT')"
      :confirm-text="t('SWEET.CONFIRM_BUTTON_TEXT')"
      :cancel-text="t('SWEET.CANCEL_BUTTON_TEXT')"
      @confirm="onDeleteConfirmed"
      @cancel="deleting = null"
    />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import { useToaster } from '@/composables/useToaster';
import { deleteEmailMessage } from '@/api/emailmessage';

// Email alarm list tab, the EmailMessageController part of
// views/fdd/emailmessage.html: a 10-column footable (page size 20,
// front-end filter box) fed by the option panel through props, with delete as
// the only row action. created / scheduled datetime arrive as epoch
// milliseconds and render like the Angular date filter
// yyyy-MM-ddTHH:mm:ss (local). data-empty="There is no data" is kept verbatim
// (the text message page says "There are no rows"; the legacy markup differs).

const props = defineProps({
  rows: { type: Array, required: true }
});

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const searchKeyword = ref('');
const deleting = ref(null);

const emptyText = 'There is no data';

const columns = computed(() => [
  { key: 'id', label: t('FDD.ID') },
  { key: 'recipient_name', label: t('FDD.RECIPIENT_NAME') },
  { key: 'recipient_email', label: t('FDD.EMAIL'), sortable: false },
  { key: 'subject', label: t('FDD.TOPIC') },
  { key: 'message', label: t('FDD.ALARM_MESSAGE'), sortable: false },
  { key: 'attachment_file_name', label: t('FDD.ATTACHMENT_NAME'), sortable: false },
  { key: 'created_datetime', label: t('FDD.ALARM_TIME') },
  { key: 'scheduled_datetime', label: t('FDD.SCHEDULE_TIME') },
  { key: 'status', label: t('SETTING.STATUS') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

// Legacy footable data-filter: case-insensitive match against the row text.
const filteredRows = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase();
  if (!keyword) {
    return props.rows;
  }
  return props.rows.filter((row) =>
    [
      'id', 'recipient_name', 'recipient_email', 'subject', 'message',
      'attachment_file_name', 'status'
    ].some((key) => String(row[key] == null ? '' : row[key]).toLowerCase().includes(keyword))
  );
});

// epoch millis -> local "yyyy-MM-ddTHH:mm:ss" like the Angular date filter
function formatTs(value) {
  if (value == null || value === '') {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  const p = (n) => String(n).padStart(2, '0');
  return date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate()) +
    'T' + p(date.getHours()) + ':' + p(date.getMinutes()) + ':' + p(date.getSeconds());
}

function confirmDelete(row) {
  deleting.value = row;
}

function onDeleteConfirmed() {
  const row = deleting.value;
  deleting.value = null;
  const template = t('FDD.EMAIL_MESSAGE');
  deleteEmailMessage(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      // legacy emits handleEmitEmailMessageTableChanged -> option execute()
      emit('changed');
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_DELETE_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}
</script>
