<template>
  <div class="panel-body">
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      @click.prevent="addApiKey"
    >
      <i class="fa fa-plus-circle" />
      {{ t('USER.ADD_API_KEY') }}
    </a>
    <br>
    <br>
    <DataTable
      :columns="columns"
      :rows="apiKeys"
    >
      <template #cell-token="{ row }">
        <span style="word-wrap: break-word;">{{ row.token }}</span>
        <button
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          style="margin-left:6px"
          @click="copyToClipboard(row)"
        >
          {{ t('SETTING.COPY') }}
        </button>
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editApiKey(row)"
        >{{ t('SETTING.EDIT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
      </template>
    </DataTable>

    <ApiKeyModal
      v-if="modal"
      :operation="modal.operation"
      :api-key="modal.apiKey"
      @save="onModalSave"
      @cancel="modal = null"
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
import { notifyLoadError } from '@/utils/listLoad';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import ApiKeyModal from '@/components/modals/ApiKeyModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listApiKeys,
  createApiKey,
  updateApiKey,
  deleteApiKey
} from '@/api/apikey';

// API key list tab, a port of apikey.html (single uib-tab) + ApiKeyController.
// 6 columns (id, name, token, created time, expires time, action) with
// add/edit/delete plus a copy-token button in the token cell. The legacy tab
// has no search box and no alert description block, so neither is rendered.

const { t } = useI18n();
const toaster = useToaster();

const apiKeys = ref([]);
const modal = ref(null);
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'token', label: t('GATEWAY.TOKEN'), sortable: false },
  { key: 'created_datetime', label: t('SETTING.CREATED_TIME') },
  { key: 'expires_datetime', label: t('SETTING.EXPIRES_TIME') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadApiKeys() {
  listApiKeys()
    .then((response) => {
      apiKeys.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function addApiKey() {
  modal.value = { operation: 'add', apiKey: null };
}

function editApiKey(row) {
  modal.value = { operation: 'edit', apiKey: row };
}

function onModalSave(apiKey) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('USER.API_KEY');
  const request = isEdit ? updateApiKey(apiKey) : createApiKey(apiKey);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadApiKeys();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t(isEdit ? 'TOASTER.ERROR_UPDATE_BODY' : 'TOASTER.ERROR_ADD_BODY', { template }),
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
  const template = t('USER.API_KEY');
  deleteApiKey(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadApiKeys();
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

// legacy copyToClipboard: navigator.clipboard with an execCommand fallback,
// both toast TOASTER.COPY_SUCCESS on success.
function copyToClipboard(row) {
  const done = () => {
    toaster.pop({
      type: 'success',
      title: t('TOASTER.SUCCESS_TITLE'),
      body: t('TOASTER.COPY_SUCCESS'),
      showCloseButton: true
    });
  };
  if (navigator.clipboard) {
    navigator.clipboard.writeText(row.token).then(done).catch(() => {
      legacyCopy(row.token);
      done();
    });
  } else {
    legacyCopy(row.token);
    done();
  }
}

function legacyCopy(text) {
  const tempInput = document.createElement('input');
  tempInput.value = text;
  document.body.appendChild(tempInput);
  tempInput.select();
  document.execCommand('copy');
  document.body.removeChild(tempInput);
}

onMounted(loadApiKeys);
</script>
