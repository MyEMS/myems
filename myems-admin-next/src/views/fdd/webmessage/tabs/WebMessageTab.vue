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
      <template #cell-message="{ row }">
        <span :title="row.message || ''">{{ ellipsis(row.message) }}</span>
        <small v-if="row.message && row.message.length > 50">...</small>
      </template>
      <template #cell-reply="{ row }">
        <span :title="row.reply || ''">{{ ellipsis(row.reply) }}</span>
        <small v-if="row.reply && row.reply.length > 50">...</small>
      </template>
      <template #cell-created_datetime="{ row }">
        {{ formatTs(row.created_datetime) }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="openAcknowledge(row)"
        >{{ t('FDD.ACKNOWLEDGE') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
      </template>
    </DataTable>

    <WebMessageModal
      v-if="acknowledging"
      :webmessage="acknowledging"
      @save="onAcknowledgeSaved"
      @cancel="acknowledging = null"
    />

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
import WebMessageModal from '../WebMessageModal.vue';
import { useToaster } from '@/composables/useToaster';
import { editWebMessage, deleteWebMessage } from '@/api/webmessage';

// Web alarm list tab, the WebMessageController part of
// views/fdd/webmessage.html: a 7-column footable (page size 20, front-end
// filter box) fed by the option panel through props, with acknowledge (dialog
// -> PUT with status "acknowledged") and delete as row actions.
// created_datetime arrives as epoch milliseconds and renders like the Angular
// date filter yyyy-MM-ddTHH:mm:ss (local). message/reply cells are truncated
// at 50 chars with a title tooltip and a trailing "..." (reply may be null,
// which AngularJS rendered as an empty cell).

const props = defineProps({
  rows: { type: Array, required: true }
});

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const searchKeyword = ref('');
const acknowledging = ref(null);
const deleting = ref(null);

const emptyText = 'There are no rows';

const columns = computed(() => [
  { key: 'id', label: t('FDD.ID') },
  { key: 'subject', label: t('FDD.TOPIC') },
  { key: 'message', label: t('FDD.ALARM_MESSAGE'), sortable: false },
  { key: 'created_datetime', label: t('FDD.ALARM_TIME') },
  { key: 'reply', label: t('FDD.ACKNOWLEDGE_MESSAGE'), sortable: false },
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
    ['id', 'subject', 'message', 'reply', 'status'].some(
      (key) => String(row[key] == null ? '' : row[key]).toLowerCase().includes(keyword)
    )
  );
});

// row.message.slice(0, 50) from the legacy template; AngularJS swallowed
// null replies as blank, so guard both.
function ellipsis(value) {
  if (!value) {
    return '';
  }
  return value.slice(0, 50);
}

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

function openAcknowledge(row) {
  // legacy $uibModal.open with angular.copy(webmessage)
  acknowledging.value = { ...row };
}

function onAcknowledgeSaved(model) {
  acknowledging.value = null;
  const template = t('FDD.WEB_MESSAGE');
  // legacy sets status = "acknowledged" on the modal result before the PUT
  const payload = { ...model, status: 'acknowledged' };
  editWebMessage(payload)
    .then((response) => {
      if (response.status === 200) {
        toaster.pop({
          type: 'success',
          title: t('TOASTER.SUCCESS_TITLE'),
          body: t('TOASTER.SUCCESS_UPDATE_BODY', { template }),
          showCloseButton: true
        });
        // legacy emits handleEmitWebMessageTableChanged -> option execute()
        emit('changed');
      } else {
        toaster.pop({
          type: 'error',
          title: t('TOASTER.ERROR_UPDATE_BODY', { template }),
          body: t((response.data && response.data.description) || 'API.ERROR'),
          showCloseButton: true
        });
      }
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_UPDATE_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

function confirmDelete(row) {
  deleting.value = row;
}

function onDeleteConfirmed() {
  const row = deleting.value;
  deleting.value = null;
  const template = t('FDD.WEB_MESSAGE');
  deleteWebMessage(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      // legacy emits handleEmitWebMessageTableChanged -> option execute()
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
