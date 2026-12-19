<template>
  <div class="panel-body">
    <DataTable
      :columns="columns"
      :rows="logs"
    >
      <template
        #cell-user_name="{ row }"
      >
        <!-- legacy: {{ log.user_name || log.user_uuid }} -->
        {{ row.user_name || row.user_uuid }}
      </template>
      <template
        #cell-request_body="{ row }"
      >
        <!-- legacy td style="max-width: 400px; word-wrap: break-word;" -->
        <span class="log-request-body">{{ row.request_body }}</span>
      </template>
    </DataTable>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DataTable from '@/components/DataTable.vue';
import { useToaster } from '@/composables/useToaster';
import { listLogs } from '@/api/log';

// Operation logs tab, 1:1 against myems-admin views/users/log/log.html
// (LogController + LogService): a single read-only table, no add/edit/delete,
// no search. Client-side pagination (15/page) is provided by DataTable; the
// legacy table has no column sorting, so every column is sortable:false.
defineProps({
  tabs: { type: Object, required: true },
});

const { t } = useI18n();
const toaster = useToaster();

const logs = ref([]);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true, sortable: false },
  { key: 'user_name', label: t('USER.USERNAME'), sortable: false },
  { key: 'request_datetime', label: t('MENU.USERSETTING.REQUEST_DATETIME_UTC'), sortable: false },
  { key: 'request_method', label: t('MENU.USERSETTING.REQUEST_METHOD'), sortable: false },
  { key: 'resource_type', label: t('MENU.USERSETTING.RESOURCE_TYPE'), sortable: false },
  { key: 'resource_id', label: t('MENU.USERSETTING.RESOURCE_ID'), sortable: false },
  { key: 'request_body', label: t('MENU.USERSETTING.REQUEST_BODY'), sortable: false },
]);

function loadLogs() {
  listLogs()
    .then((response) => {
      logs.value = response.status === 200 && Array.isArray(response.data) ? response.data : [];
    })
    .catch((err) => {
      logs.value = [];
      if (err && err.description) {
        toaster.pop({
          type: 'error',
          // legacy referenced TOASTER.ERROR_TITLE, which the bundle never
          // defines; reuse the existing API.ERROR phrase as the title.
          title: t('API.ERROR'),
          body: t(err.description),
          showCloseButton: true,
        });
      }
    });
}

onMounted(() => {
  loadLogs();
});
</script>

<style scoped>
.log-request-body {
  display: inline-block;
  max-width: 400px;
  word-wrap: break-word;
  text-align: center;
}
</style>
