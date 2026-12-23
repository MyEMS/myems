<template>
  <div class="panel-body">
    <DataTable
      :columns="columns"
      :rows="users"
    >
      <template #cell-phone="{ row }">
        {{ row.phone || '-' }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-if="row.name !== 'administrator'"
          v-write
          class="btn btn-info btn-rounded btn-xs"
          href="#"
          @click.prevent="approveUser(row)"
        >{{ t('USER.APPROVE_USER') }}</a>
        <a
          v-if="row.name !== 'administrator'"
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
      </template>
    </DataTable>

    <ApproveUserModal
      v-if="approving"
      :user="approving"
      :privileges="privileges"
      @save="onApproveSave"
      @cancel="approving = null"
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
import ApproveUserModal from '@/components/modals/ApproveUserModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listNewUsers,
  deleteNewUser,
  approveUser as approveUserApi,
  listPrivileges
} from '@/api/user';

// New user (approval queue) tab, a port of user.html (second uib-tab) +
// NewUserController. 6 columns (id, name, display_name, email, phone, action);
// the API list has no phone, so the column keeps the legacy "-" fallback.
// Approving a user emits("changed") so the user list tab reloads (the legacy
// master relayed handleEmitNewUserChanged -> UserController.getAllUsers).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const users = ref([]);
const privileges = ref([]);
const approving = ref(null);
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('USER.USERNAME') },
  { key: 'display_name', label: t('USER.DISPLAY_NAME') },
  { key: 'email', label: t('USER.EMAIL') },
  { key: 'phone', label: t('USER.PHONE') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadUsers() {
  listNewUsers()
    .then((response) => {
      users.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function loadPrivileges() {
  listPrivileges()
    .then((response) => {
      privileges.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function approveUser(row) {
  approving.value = row;
}

function onApproveSave(user) {
  const template = t('SETTING.USER');
  approveUserApi(user)
    .then(() => {
      approving.value = null;
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadUsers();
      emit('changed');
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_ADD_BODY', { template }),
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
  const template = t('SETTING.USER');
  deleteNewUser(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadUsers();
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
  loadUsers();
  loadPrivileges();
});
</script>
