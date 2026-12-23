<template>
  <div class="panel-body">
    <div class="row">
      <div class="col-md-3">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-outline"
          href="#"
          @click.prevent="addUser"
        >
          <i class="fa fa-plus-circle" />
          {{ t('USER.ADD_USER') }}
        </a>
      </div>
      <div class="col-md-9">
        <input
          v-model="searchKeyword"
          type="text"
          class="form-control m-b-xs"
          :placeholder="t('SETTING.SEARCH')"
          @input="onSearchInput"
        >
      </div>
    </div>
    <DataTable
      :columns="columns"
      :rows="users"
    >
      <template #cell-phone="{ row }">
        {{ row.phone || '-' }}
      </template>
      <template #cell-is_admin="{ row }">
        {{ row.is_admin ? 'Y' : 'N' }}
      </template>
      <template #cell-is_read_only="{ row }">
        {{ row.is_read_only == null ? '' : (row.is_read_only ? 'Y' : 'N') }}
      </template>
      <template #cell-privilege="{ row }">
        {{ row.privilege ? row.privilege.name : '' }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-if="canManageUser(row)"
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editUser(row)"
        >{{ t('SETTING.EDIT') }}</a>
        <a
          v-if="canManageUser(row) && row.name !== 'administrator'"
          v-write
          class="btn btn-info btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="resetPasswordUser(row)"
        >{{ t('USER.RESET_PASSWORD') }}</a>
        <a
          v-if="canManageUser(row) && row.name !== 'administrator'"
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
        <a
          v-if="canManageUser(row) && row.is_locked"
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left:4px"
          @click.prevent="confirmUnlock(row)"
        >{{ t('SETTING.UNLOCK') }}</a>
      </template>
    </DataTable>

    <UserModal
      v-if="modal"
      :operation="modal.operation"
      :user="modal.user"
      :privileges="privileges"
      @save="onModalSave"
      @cancel="modal = null"
    />

    <ResetPasswordModal
      v-if="resetting"
      :user="resetting"
      @save="onResetSave"
      @cancel="resetting = null"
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

    <AppConfirm
      v-if="unlocking"
      :title="t('SWEET.UNLOCK_TITLE')"
      :text="t('SWEET.TEXT')"
      :confirm-text="t('SWEET.UNLOCK_CONFIRM_BUTTON_TEXT')"
      :cancel-text="t('SWEET.CANCEL_BUTTON_TEXT')"
      @confirm="onUnlockConfirmed"
      @cancel="unlocking = null"
    />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import UserModal from '@/components/modals/UserModal.vue';
import ResetPasswordModal from '@/components/modals/ResetPasswordModal.vue';
import { useToaster } from '@/composables/useToaster';
import { createLatestGate, notifyLoadError, reloadKeepingSearch } from '@/utils/listLoad';
import { useUserStore } from '@/stores/user';
import {
  listUsers,
  searchUsers,
  createUser,
  updateUser,
  deleteUser,
  resetPassword,
  unlockUser,
  listPrivileges
} from '@/api/user';

// User list tab, a port of user.html (first uib-tab) + UserController.
// Add / edit / reset password / delete / unlock, plus a 300ms debounced
// search (GET /users?q=). id===1 is the protected super admin, editable only
// by the logged-in id===1 account (legacy canManageUser). The legacy tab has
// no CollapseAlert description block, so none is rendered. A `version` prop
// bumps reload the list when a new user is approved (the master broadcast).

const props = defineProps({
  version: { type: Number, default: 0 }
});

const { t } = useI18n();
const toaster = useToaster();
const userStore = useUserStore();

const users = ref([]);
const privileges = ref([]);
const modal = ref(null);
const resetting = ref(null);
const deleting = ref(null);
const unlocking = ref(null);
const searchKeyword = ref('');
let searchTimer = null;

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('USER.USERNAME') },
  { key: 'display_name', label: t('USER.DISPLAY_NAME') },
  { key: 'email', label: t('USER.EMAIL') },
  { key: 'phone', label: t('USER.PHONE') },
  { key: 'is_admin', label: t('USER.IS_ADMIN') },
  { key: 'is_read_only', label: t('USER.IS_READ_ONLY') },
  { key: 'privilege', label: t('USER.PRIVILEGE') },
  { key: 'account_expiration_datetime', label: t('USER.ACCOUNT_EXPIRATION_DATETIME') },
  { key: 'password_expiration_datetime', label: t('USER.PASSWORD_EXPIRATION_DATETIME') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function isProtectedSuperAdmin(row) {
  return !!row && row.id === 1;
}

function canManageUser(row) {
  if (!isProtectedSuperAdmin(row)) return true;
  const cur = userStore.currentUser;
  return !!cur && cur.id === 1;
}

const usersGate = createLatestGate();

function loadUsers() {
  const requestSeq = usersGate.next();
  listUsers()
    .then((response) => {
      if (!usersGate.isCurrent(requestSeq)) {
        return;
      }
      users.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      if (!usersGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

function searchUsersNow(keyword) {
  const requestSeq = usersGate.next();
  searchUsers(keyword)
    .then((response) => {
      if (!usersGate.isCurrent(requestSeq)) {
        return;
      }
      users.value = response.status === 200 ? response.data : [];
    })
    .catch((err) => {
      if (!usersGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

function reloadUserList() {
  reloadKeepingSearch(searchKeyword.value, loadUsers, searchUsersNow);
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

function onSearchInput() {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    const keyword = searchKeyword.value.trim();
    if (!keyword) {
      loadUsers();
      return;
    }
    searchUsersNow(keyword);
  }, 300);
}

function addUser() {
  modal.value = { operation: 'add', user: null };
}

function editUser(row) {
  modal.value = { operation: 'edit', user: row };
}

function onModalSave(user) {
  const isEdit = modal.value.operation === 'edit';
  const template = t('SETTING.USER');
  const request = isEdit ? updateUser(user) : createUser(user);
  request
    .then(() => {
      modal.value = null;
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadUserList();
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

function resetPasswordUser(row) {
  resetting.value = row;
}

function onResetSave(payload) {
  const template = t('SETTING.USER');
  resetPassword(payload.name, payload.password)
    .then(() => {
      resetting.value = null;
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_UPDATE_BODY', { template }),
        showCloseButton: true
      });
      reloadUserList();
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
  const template = t('SETTING.USER');
  deleteUser(row.id)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadUserList();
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

function confirmUnlock(row) {
  unlocking.value = row;
}

function onUnlockConfirmed() {
  const row = unlocking.value;
  unlocking.value = null;
  const template = t('SETTING.USER');
  unlockUser(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_UNLOCK_BODY', { template }),
        showCloseButton: true
      });
      reloadUserList();
    })
    .catch((err) => {
      toaster.pop({
        type: 'error',
        title: t('TOASTER.ERROR_UNLOCK_BODY', { template }),
        body: t((err && err.description) || 'API.ERROR'),
        showCloseButton: true
      });
    });
}

watch(
  () => props.version,
  () => reloadUserList()
);

onMounted(() => {
  loadUsers();
  loadPrivileges();
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});
</script>
