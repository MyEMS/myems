<template>
  <div class="panel-body">
    <CollapseAlert
      :text="t('SETTING.CATEGORY_DESCRIPTION')"
      :more-text="t('SETTING.CATEGORY_DESCRIPTION_MORE')"
    />
    <a
      v-write
      class="btn btn-primary btn-rounded btn-outline"
      href="#"
      @click.prevent="addCategory"
    >
      <i class="fa fa-plus-circle" />
      {{ t('SETTING.ADD_CATEGORY') }}
    </a>
    <br>
    <br>
    <DataTable
      :columns="columns"
      :rows="categories"
    >
      <template #cell-action="{ row }">
        <a
          v-write
          class="btn btn-primary btn-rounded btn-xs"
          href="#"
          @click.prevent="editCategory(row)"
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

    <EnergyCategoryModal
      v-if="modal"
      :operation="modal.operation"
      :category="modal.category"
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
import EnergyCategoryModal from '@/components/modals/EnergyCategoryModal.vue';
import { useToaster } from '@/composables/useToaster';
import { createCategory, updateCategory, deleteCategory } from '@/api/category';

// Energy Category tab, a port of EnergyCategoryController in
// app/controllers/settings/category/energycategory.controller.js.
// The categories array is owned by the page component (legacy shared
// $scope) so the Energy Item dropdown stays in sync after changes
// (legacy handleEmitEnergyCategoryChanged).

defineProps({
  categories: { type: Array, default: () => [] }
});

const emit = defineEmits(['changed']);

const { t } = useI18n();
const toaster = useToaster();

const modal = ref(null); // { operation: 'add' | 'edit', category }
const deleting = ref(null); // row pending delete confirmation

const columns = computed(() => [
  { key: 'id', label: t('SETTING.ID'), numeric: true },
  { key: 'name', label: t('SETTING.NAME') },
  { key: 'unit_of_measure', label: t('SETTING.UNIT') },
  { key: 'kgce', label: t('SETTING.KGCE'), numeric: true },
  { key: 'kgco2e', label: t('SETTING.KGCO2E'), numeric: true },
  { key: 'action', label: t('SETTING.ACTION'), sortable: false }
]);

function addCategory() {
  modal.value = { operation: 'add', category: null };
}

function editCategory(row) {
  modal.value = { operation: 'edit', category: row };
}

// Legacy uib-modal closes on ok() before the request is sent
function onModalSave(category) {
  const isEdit = modal.value.operation === 'edit';
  modal.value = null;
  const template = t('SETTING.CATEGORY');
  const request = isEdit ? updateCategory(category) : createCategory(category);
  request
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t(isEdit ? 'TOASTER.SUCCESS_UPDATE_BODY' : 'TOASTER.SUCCESS_ADD_BODY', { template }),
        showCloseButton: true
      });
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
  deleting.value = null; // closeOnConfirm
  const template = t('SETTING.CATEGORY');
  deleteCategory(row)
    .then(() => {
      toaster.pop({
        type: 'success',
        title: t('TOASTER.SUCCESS_TITLE'),
        body: t('TOASTER.SUCCESS_DELETE_BODY', { template }),
        showCloseButton: true
      });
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
