<template>
  <div class="panel-body">
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      @click.prevent="addPrivilege"
    >
      <i class="fa fa-plus-circle" />
      {{ t('USER.ADD_PRIVILEGE') }}
    </a>
    <br>
    <br>
    <DataTable
      :columns="columns"
      :rows="privileges"
    >
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editPrivilege(row)"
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

    <PrivilegeModal
      v-if="modal"
      :operation="modal.operation"
      :privilege="modal.privilege"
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
import PrivilegeModal from '@/components/modals/PrivilegeModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listPrivileges,
  createPrivilege,
  updatePrivilege,
  deletePrivilege
} from '@/api/privilege';

// Privilege list tab, a port of privilege.html (single uib-tab) +
// PrivilegeController.  3 columns (id, name, action) with add/edit/delete.
// The legacy tab has no search box and no alert description block, so neither
// is rendered.  Delete is confirmed via SWEET; the API rejects it with
// THERE_IS_RELATION_WITH_USERS when the privilege is still attached to a user.

const { t } = useI18n();
const toaster = useToaster();

const privileges = ref([]);
const modal = ref(null);
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadPrivileges() {
  listPrivileges()
    .then((response) => {
      privileges.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function addPrivilege() {
  modal.value = { operation: 'add', privilege: null };
}

function editPrivilege(row) {
  modal.value = { operation: 'edit', privilege: row };
}

function onModalSave(privilege) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('USER.PRIVILEGE');
  const request = isEdit ? updatePrivilege(privilege) : createPrivilege(privilege);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadPrivileges();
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
  const template = t('USER.PRIVILEGE');
  deletePrivilege(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadPrivileges();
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

onMounted(loadPrivileges);
</script>
