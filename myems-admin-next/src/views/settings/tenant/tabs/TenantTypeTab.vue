<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.TENANT_TYPE_DESCRIPTION')"
      :more-text="t('SETTING.TENANT_TYPE_DESCRIPTION_MORE')"
    />
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      @click.prevent="addTenantType"
    >
      <i class="fa fa-plus-circle" />
      {{ t('SETTING.ADD_TENANT_TYPE') }}
    </a>
    <br>
    <DataTable
      :columns="columns"
      :rows="tenantTypes"
    >
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editTenantType(row)"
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

    <TenantTypeModal
      v-if="modal"
      :operation="modal.operation"
      :tenant-type="modal.tenantType"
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
import TenantTypeModal from '@/components/modals/TenantTypeModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listTenantTypes, createTenantType, updateTenantType, deleteTenantType } from '@/api/tenanttype';

// Tenant Type list tab, a port of tenant.html (second uib-tab) + TenantTypeController.
// Simple CRUD with confirm delete. Emits changed to bump tenantTypeVersion
// so TenantTab reloads its tenant_type dropdown.

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const tenantTypes = ref([]);
const modal = ref(null);
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.TENANT_TYPE_NAME') },
  { key: 'description', label: t('SETTING.DESCRIPTION') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadTenantTypes() {
  listTenantTypes()
    .then((response) => {
      tenantTypes.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function addTenantType() {
  modal.value = { operation: 'add', tenantType: null };
}

function editTenantType(row) {
  modal.value = { operation: 'edit', tenantType: row };
}

function onModalSave(tenantType) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('SETTING.TENANT_TYPE');
  const request = isEdit ? updateTenantType(tenantType) : createTenantType(tenantType);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadTenantTypes();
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
  const template = t('SETTING.TENANT_TYPE');
  deleteTenantType(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadTenantTypes();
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
  loadTenantTypes();
});
</script>
