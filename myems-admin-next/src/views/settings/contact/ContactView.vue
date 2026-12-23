<template>
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="tabs-container">
          <ul class="nav nav-tabs">
            <li class="active">
              <a href="#">{{ t('SETTING.CONTACT') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <div class="panel-body">
                <CollapseAlert
                  :text="t('SETTING.CONTACT_DESCRIPTION')"
                  :more-text="t('SETTING.CONTACT_DESCRIPTION_MORE')"
                />
                <div class="row">
                  <div class="col-md-3">
                    <a
                      v-write
                      class="btn btn-primary btn-rounded btn-outline"
                      href="#"
                      @click.prevent="addContact"
                    >
                      <i class="fa fa-plus-circle" />
                      {{ t('SETTING.ADD_CONTACT') }}
                    </a>
                  </div>
                  <div class="col-md-9">
                    <input
                      v-model="searchKeyword"
                      type="text"
                      class="form-control m-b-xs"
                      :placeholder="t('SETTING.SEARCH')"
                      @input="searchContacts"
                    >
                  </div>
                </div>
                <DataTable
                  :columns="columns"
                  :rows="contacts"
                >
                  <template #cell-description="{ row }">
                    {{ row.description }}
                  </template>
                  <template #cell-action="{ row }">
                    <a
                      v-write
                      class="btn btn-primary btn-rounded btn-xs"
                      href="#"
                      @click.prevent="editContact(row)"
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
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <ContactModal
      v-if="modal"
      :operation="modal.operation"
      :contact="modal.contact"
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
import { createLatestGate, notifyLoadError } from '@/utils/listLoad';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import ContactModal from '@/components/modals/ContactModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listContacts,
  searchContacts as searchContactsApi,
  createContact,
  updateContact,
  deleteContact
} from '@/api/contact';

// "Contact" page (menu item /settings/contact), a port of
// views/settings/contact/contact.html + ContactController. Single-tab list
// with a 300ms debounced search and plain CRUD; unlike the tariff page the
// legacy contact module has no export/import/clone buttons.

const { t } = useI18n();
const toaster = useToaster();

const contacts = ref([]);
const searchKeyword = ref('');

const modal = ref(null); // { operation, contact }
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'email', label: t('CONTACT.EMAIL') },
  { key: 'phone', label: t('CONTACT.PHONE') },
  { key: 'description', label: t('SETTING.DESCRIPTION') + ' (' + t('SETTING.OPTIONAL') + ')' },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

const listGate = createLatestGate();

function reloadContactsList() {
  const keyword = (searchKeyword.value || '').trim();
  if (keyword) {
    searchContacts();
    return;
  }
  loadContacts();
}

function loadContacts() {
  const requestSeq = listGate.next();
  listContacts()
    .then((response) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      contacts.value = response.data;
    })
    .catch((err) => {
      if (!listGate.isCurrent(requestSeq)) {
        return;
      }
      notifyLoadError(err);
    });
}

let searchTimer = null;
function searchContacts() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  const keyword = (searchKeyword.value || '').trim();
  searchTimer = setTimeout(() => {
    if (!keyword) {
      reloadContactsList();
      return;
    }
    const requestSeq = listGate.next();
    searchContactsApi(keyword)
      .then((response) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        contacts.value = response.status === 200 ? response.data : [];
      })
      .catch((err) => {
        if (!listGate.isCurrent(requestSeq)) {
          return;
        }
        notifyLoadError(err);
      });
  }, 300);
}

function addContact() {
  modal.value = { operation: 'add', contact: null };
}

function editContact(row) {
  modal.value = { operation: 'edit', contact: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(contact) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('SETTING.CONTACT');
  const request = isEdit ? updateContact(contact) : createContact(contact);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      reloadContactsList();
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
  const template = t('SETTING.CONTACT');
  deleteContact(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      reloadContactsList();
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
  loadContacts();
});

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
});
</script>
