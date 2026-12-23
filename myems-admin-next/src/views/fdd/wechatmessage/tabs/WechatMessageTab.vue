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
      <template #cell-created_datetime_utc="{ row }">
        {{ formatTs(row.created_datetime_utc) }}
      </template>
      <template #cell-scheduled_datetime_utc="{ row }">
        {{ formatTs(row.scheduled_datetime_utc) }}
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
import { deleteWechatMessage } from '@/api/wechatmessage';

// WeChat alarm list tab, the WechatMessageController part of
// views/fdd/wechatmessage.html: a 10-column footable (page size 20, front-end
// filter box) fed by the option panel through props, with delete as the only
// row action. Like the text / email message pages the datetimes arrive as
// epoch milliseconds (but under the _utc-suffixed keys created_datetime_utc /
// scheduled_datetime_utc, a wechat-only naming) and render like the Angular
// date filter yyyy-MM-ddTHH:mm:ss (local). data-empty="There are no rows".

const props = defineProps({
  rows: { type: Array, required: true }
});

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const searchKeyword = ref('');
const deleting = ref(null);

const emptyText = 'There are no rows';

const columns = computed(() => [
  { key: 'id', label: t('FDD.ID') },
  { key: 'recipient_name', label: t('FDD.RECIPIENT_NAME') },
  { key: 'recipient_openid', label: t('FDD.WECHAT_ID') },
  { key: 'message_template_id', label: t('FDD.MESSAGE_FORMAT'), sortable: false },
  { key: 'message_data', label: t('FDD.ALARM_MESSAGE'), sortable: false },
  { key: 'created_datetime_utc', label: t('FDD.ALARM_TIME') },
  { key: 'scheduled_datetime_utc', label: t('FDD.SCHEDULE_TIME') },
  { key: 'acknowledge_code', label: t('FDD.ACKNOWLEDGE_CODE'), sortable: false },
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
      'id', 'recipient_name', 'recipient_openid', 'message_template_id',
      'message_data', 'acknowledge_code', 'status'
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
  const template = t('FDD.WECHAT_MESSAGE');
  deleteWechatMessage(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      // legacy emits handleEmitWechatMessageTableChanged -> option execute()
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
