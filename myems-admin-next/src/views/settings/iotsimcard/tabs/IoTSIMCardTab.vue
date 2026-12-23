<template>
  <div class="panel-body">
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      @click.prevent="addIoTSIMCard"
    >
      <i class="fa fa-plus-circle" />
      {{ t('IOTSIMCARD.ADD_IOTSIMCARD') }}
    </a>
    <br>
    <br>
    <DataTable
      :columns="columns"
      :rows="iotsimcards"
    >
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editIoTSIMCard(row)"
        >{{ t('SETTING.EDIT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 4px"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
      </template>
    </DataTable>

    <IoTSIMCardModal
      v-if="modal"
      :operation="modal.operation"
      :iotsimcard="modal.iotsimcard"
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
import IoTSIMCardModal from '@/components/modals/IoTSIMCardModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listIoTSIMCards,
  createIoTSIMCard as createIoTSIMCardApi,
  updateIoTSIMCard as updateIoTSIMCardApi,
  deleteIoTSIMCard as deleteIoTSIMCardApi
} from '@/api/iotsimcard';

// IoT SIM Card tab, a port of iotsimcard.html + IoTSIMCardController. A single
// list (no search box in the legacy markup, no import/export/clone endpoints)
// with add/edit/delete only; the other columns (imsi, operator, status, times,
// traffic) are maintained server-side and rendered as-is. The traffic headers
// carry the legacy "(MB)" suffix.

const { t } = useI18n();
const toaster = useToaster();

const iotsimcards = ref([]);
const modal = ref(null); // { operation, iotsimcard }
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'iccid', label: t('IOTSIMCARD.ICCID') },
  { key: 'imsi', label: t('IOTSIMCARD.IMSI') },
  { key: 'operator', label: t('IOTSIMCARD.OPERATOR') },
  { key: 'status', label: t('IOTSIMCARD.STATUS') },
  { key: 'active_time', label: t('IOTSIMCARD.ACTIVE_TIME') },
  { key: 'open_time', label: t('IOTSIMCARD.OPEN_TIME') },
  { key: 'expiration_time', label: t('IOTSIMCARD.EXPIRATION_TIME') },
  { key: 'used_traffic', label: t('IOTSIMCARD.USED_TRAFFIC') + '(MB)' },
  { key: 'total_traffic', label: t('IOTSIMCARD.TOTAL_TRAFFIC') + '(MB)' },
  { key: 'description', label: t('IOTSIMCARD.DESCRIPTION') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadIoTSIMCards() {
  listIoTSIMCards()
    .then((response) => {
      iotsimcards.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function addIoTSIMCard() {
  modal.value = { operation: 'add', iotsimcard: null };
}

function editIoTSIMCard(row) {
  modal.value = { operation: 'edit', iotsimcard: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(iotsimcard) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('SETTING.IOTSIMCARD');
  const request = isEdit ? updateIoTSIMCardApi(iotsimcard) : createIoTSIMCardApi(iotsimcard);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadIoTSIMCards();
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
  const template = t('SETTING.IOTSIMCARD');
  deleteIoTSIMCardApi(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadIoTSIMCards();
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

onMounted(() => {
  loadIoTSIMCards();
});
</script>
