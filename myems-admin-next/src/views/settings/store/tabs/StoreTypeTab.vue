<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.STORE_TYPE_DESCRIPTION')"
      :more-text="t('SETTING.STORE_TYPE_DESCRIPTION_MORE')"
    />
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      @click.prevent="addStoreType"
    >
      <i class="fa fa-plus-circle" />
      {{ t('SETTING.ADD_STORE_TYPE') }}
    </a>
    <br>
    <DataTable
      :columns="columns"
      :rows="storeTypes"
    >
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editStoreType(row)"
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

    <StoreTypeModal
      v-if="modal"
      :operation="modal.operation"
      :store-type="modal.storeType"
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
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import StoreTypeModal from '@/components/modals/StoreTypeModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listStoreTypes, createStoreType, updateStoreType, deleteStoreType } from '@/api/storetype';

// Store Type list tab, a port of store.html (second uib-tab) + StoreTypeController.
// Simple CRUD with confirm delete. Emits changed to bump storeTypeVersion
// so StoreTab reloads its store_type dropdown.

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const storeTypes = ref([]);
const modal = ref(null);
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.STORE_TYPE_NAME') },
  { key: 'description', label: t('SETTING.DESCRIPTION') },
  { key: 'simplified_code', label: t('SETTING.STORE_TYPE_SIMPLIFIED_CODE') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadStoreTypes() {
  listStoreTypes()
    .then((response) => {
      storeTypes.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function addStoreType() {
  modal.value = { operation: 'add', storeType: null };
}

function editStoreType(row) {
  modal.value = { operation: 'edit', storeType: row };
}

function onModalSave(storeType) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('SETTING.STORE_TYPE');
  const request = isEdit ? updateStoreType(storeType) : createStoreType(storeType);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadStoreTypes();
      emit('changed');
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
  const template = t('SETTING.STORE_TYPE');
  deleteStoreType(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadStoreTypes();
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

onMounted(() => {
  loadStoreTypes();
});
</script>
