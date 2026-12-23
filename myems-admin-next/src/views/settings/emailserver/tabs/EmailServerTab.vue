<template>
  <div class="panel-body">
    <!-- Legacy add / delete buttons are commented out in emailserver.html,
         so the table only renders the edit action per row. -->
    <DataTable
      :columns="columns"
      :rows="emailservers"
    >
      <template #cell-requires_authentication="{ row }">
        {{ row.requires_authentication }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editEmailServer(row)"
        >{{ t('SETTING.EDIT') }}</a>
      </template>
    </DataTable>

    <EmailServerModal
      v-if="modal"
      :operation="modal.operation"
      :emailserver="modal.emailserver"
      @save="onModalSave"
      @cancel="modal = null"
    />
  </div>
</template>

<script setup>
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DataTable from '@/components/DataTable.vue';
import EmailServerModal from '@/components/modals/EmailServerModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listEmailServers, updateEmailServer } from '@/api/emailserver';

// Email server list tab, a port of emailserver.html (the single uib-tab) +
// EmailServerController: a 7-column table (no search box, no add / import)
// where each row only offers edit; the legacy page loads the list once and
// reloads it after every successful update.

const { t } = useI18n();
const toaster = useToaster();

const emailservers = ref([]);
const modal = ref(null); // { operation, emailserver }

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'host', label: t('SETTING.HOST') },
  { key: 'port', label: t('SETTING.PORT') },
  { key: 'requires_authentication', label: t('SETTING.REQUIRES_AUTHENTICATION') },
  { key: 'user_name', label: t('SETTING.USER_NAME') },
  { key: 'from_addr', label: t('SETTING.FROM_ADDR') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadEmailServers() {
  listEmailServers()
    .then((response) => {
      emailservers.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function editEmailServer(row) {
  modal.value = { operation: 'edit', emailserver: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses); the
// whole row goes into the {"data": ...} envelope like emailserver.service.js,
// with port coerced back to a number (the form input is type="number").
function onModalSave(server) {
  modal.value = null;
  const payload = { ...server, port: Number(server.port) };
  const template = t('SETTING.EMAIL_SERVER');
  updateEmailServer(payload)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_UPDATE_BODY', { template }),
        showCloseButton: true
      });
      loadEmailServers();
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

onMounted(() => {
  loadEmailServers();
});
</script>
