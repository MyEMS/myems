<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.COSTCENTER_DESCRIPTION')"
      :more-text="t('SETTING.COSTCENTER_DESCRIPTION_MORE')"
    />
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      @click.prevent="addCostCenter"
    >
      <i class="fa fa-plus-circle" />
      {{ t('SETTING.ADD_COSTCENTER') }}
    </a>
    <br>
    <br>
    <DataTable
      :columns="columns"
      :rows="settings.costcenters"
    >
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editCostCenter(row)"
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

    <CostCenterModal
      v-if="modal"
      :operation="modal.operation"
      :cost-center="modal.costCenter"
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
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import CostCenterModal from '@/components/modals/CostCenterModal.vue';
import { useToaster } from '@/composables/useToaster';
import { useSettingsStore } from '@/stores/settings';
import { createCostCenter, updateCostCenter, deleteCostCenter } from '@/api/costcenter';

// Cost center list tab, a port of views/settings/costcenter/costcenter.html
// (first uib-tab) + CostCenterController. No search box (legacy difference).
// The parent view owns the shared list load; this tab asks for a reload and
// emits "changed" after every successful CRUD so the binding tabs reset
// (legacy $emit('handleEmitCostCenterChanged') broadcast).

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();
const settings = useSettingsStore();

const modal = ref(null); // { operation, costCenter }
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'external_id', label: t('COSTCENTER.EXTERNAL_ID') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function addCostCenter() {
  modal.value = { operation: 'add', costCenter: null };
}

function editCostCenter(row) {
  modal.value = { operation: 'edit', costCenter: row };
}

// Legacy uib-modal closes before the request is sent (ok() dismisses).
function onModalSave(costCenter) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('SETTING.COSTCENTER');
  const request = isEdit ? updateCostCenter(costCenter) : createCostCenter(costCenter);
  request
    .then(async () => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      await settings.loadCostCenters();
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
  const template = t('SETTING.COSTCENTER');
  deleteCostCenter(row)
    .then(async () => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      await settings.loadCostCenters();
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
</script>
