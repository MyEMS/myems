<template>
  <div class="wrapper wrapper-content animated fadeInRight">
    <div class="row">
      <div class="col-lg-12">
        <div class="tabs-container">
          <ul class="nav nav-tabs">
            <li class="active">
              <a href="#">{{ t('PROTOCOL.PROTOCOL') }}</a>
            </li>
          </ul>
          <div class="tab-content">
            <div class="tab-pane active">
              <div class="panel-body">
                <CollapseAlert
                  :text="t('SETTING.PROTOCOL_DESCRIPTION')"
                  :more-text="t('SETTING.PROTOCOL_DESCRIPTION_MORE')"
                />
                <a
                  v-write
                  class="btn btn-primary btn-rounded btn-outline"
                  href="#"
                  @click.prevent="addProtocol"
                >
                  <i class="fa fa-plus-circle" />
                  {{ t('PROTOCOL.ADD_PROTOCOL') }}
                </a>
                <!-- Legacy leaves two empty <br> spacers before the table -->
                <br>
                <br>
                <DataTable
                  :columns="columns"
                  :rows="protocols"
                >
                  <template #cell-action="{ row }">
                    <a
                      v-write
                      class="btn btn-primary btn-rounded btn-xs"
                      href="#"
                      @click.prevent="editProtocol(row)"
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

    <ProtocolModal
      v-if="modal"
      :operation="modal.operation"
      :protocol="modal.protocol"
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
import ProtocolModal from '@/components/modals/ProtocolModal.vue';
import { useToaster } from '@/composables/useToaster';
import {
  listProtocols,
  createProtocol,
  updateProtocol,
  deleteProtocol
} from '@/api/protocol';

// "Protocol" page (menu item /settings/protocol), a port of
// views/settings/protocol/protocol.html + ProtocolController. Single-tab
// plain CRUD list (id / name / code); the legacy page has no search box and
// no export/import/clone buttons, so none are added here.

const { t } = useI18n();
const toaster = useToaster();

const protocols = ref([]);

const modal = ref(null); // { operation, protocol }
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'code', label: t('PROTOCOL.CODE') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadProtocols() {
  listProtocols()
    .then((response) => {
      protocols.value = response.data;
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function addProtocol() {
  modal.value = { operation: 'add', protocol: null };
}

function editProtocol(row) {
  modal.value = { operation: 'edit', protocol: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(protocol) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('PROTOCOL.PROTOCOL');
  const request = isEdit ? updateProtocol(protocol) : createProtocol(protocol);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadProtocols();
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
  const template = t('PROTOCOL.PROTOCOL');
  deleteProtocol(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadProtocols();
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
  loadProtocols();
});
</script>
