<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.ENERGY_ITEM_DESCRIPTION')"
      :more-text="t('SETTING.ENERGY_ITEM_DESCRIPTION_MORE')"
    />
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      @click.prevent="addEnergyItem"
    >
      <i class="fa fa-plus-circle" />
      {{ t('SETTING.ADD_ENERGY_ITEM') }}
    </a>
    <br>
    <br>
    <DataTable
      :columns="columns"
      :rows="energyItems"
    >
      <template #cell-energy_category="{ row }">
        {{ row.energy_category ? row.energy_category.name : '' }}
      </template>
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editEnergyItem(row)"
        >{{ t('SETTING.EDIT') }}</a>
        <a
          v-write
          class="btn btn-danger btn-rounded btn-xs"
          href="#"
          style="margin-left: 6px"
          @click.prevent="confirmDelete(row)"
        >{{ t('SETTING.DELETE') }}</a>
      </template>
    </DataTable>

    <EnergyItemModal
      v-if="modal"
      :operation="modal.operation"
      :energy-item="modal.energyItem"
      :categories="categories"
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
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CollapseAlert from '@/components/CollapseAlert.vue';
import DataTable from '@/components/DataTable.vue';
import AppConfirm from '@/components/AppConfirm.vue';
import EnergyItemModal from '@/components/modals/EnergyItemModal.vue';
import { useToaster } from '@/composables/useToaster';
import { listEnergyItems, createEnergyItem, updateEnergyItem, deleteEnergyItem } from '@/api/energyitem';
import { notifyLoadError } from '@/utils/listLoad';

// Energy Item tab, a port of EnergyItemController in
// app/controllers/settings/category/energyitem.controller.js.
// The category dropdown options come from the page component and are
// refreshed whenever the categories change (legacy
// handleBroadcastEnergyCategoryChanged -> getAllCategories).

defineProps({
  categories: { type: Array, default: () => [] }
});

const { t } = useI18n();
const toaster = useToaster();

const energyItems = ref([]);
const modal = ref(null); // { operation: 'add' | 'edit', energyItem }
const deleting = ref(null);

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'energy_category', label: t('SETTING.CATEGORY') },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function loadEnergyItems() {
  listEnergyItems()
    .then((response) => {
      energyItems.value = response.data;
    })
    .catch((err) => {
      notifyLoadError(err);
    });
}

function addEnergyItem() {
  modal.value = { operation: 'add', energyItem: null };
}

function editEnergyItem(row) {
  modal.value = { operation: 'edit', energyItem: row };
}

// Legacy uib-modal closes on ok() before the request is sent
function onModalSave(energyItem) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('SETTING.ENERGY_ITEM');
  const request = isEdit ? updateEnergyItem(energyItem) : createEnergyItem(energyItem);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
      loadEnergyItems();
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
  deleting.value = null; // closeOnConfirm
  const template = t('SETTING.ENERGY_ITEM');
  deleteEnergyItem(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
      loadEnergyItems();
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
  loadEnergyItems();
});
</script>
